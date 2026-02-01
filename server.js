import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

const getDevices = () => {
    const rawData = fs.readFileSync(path.join(__dirname, "data", "devices.json"), "utf-8");
    let devices = JSON.parse(rawData);
    return devices.map(d => ({
        ...d,
        price: parseFloat(d.price.toString().replace(/[^0-9.]/g, ''))
    }));
};

const getScore = (d) => {
    let s = 60;
    if (d.battery_mah > 4000) s += 20;
    if (d.ram_gb >= 8) s += 20;
    if (d.os === "iOS") s += 5;
    return Math.min(s, 100);
};

app.get("/", (req, res) => {
    const devices = getDevices().map(d => ({...d, survival_index: getScore(d)}));
    res.render("devices", { devices });
});

app.get("/device/:id", (req, res) => {
    const devices = getDevices();
    const device = devices.find(d => d.id == req.params.id);
    if (!device) return res.status(404).send("Device not found");
    res.render("device", { device, score: getScore(device) });
});

app.get("/compare/:ids", (req, res) => {
    const ids = req.params.ids.split(',').map(Number);
    const dList = getDevices().filter(d => ids.includes(d.id));
    res.render("compare", { dList });
});

app.get("/api/market-data", async (req, res) => {
    try {
        // Gets real-time INR rates from a public API
        const response = await fetch('https://open.er-api.com/v6/latest/INR');
        const data = await response.json();
        res.json({
            status: "Online",
            usd_rate: data.rates.USD,
            last_sync: new Date().toLocaleTimeString()
        });
    } catch (error) {
        // Fallback so the app doesn't crash if internet is slow
        res.json({ status: "Offline", usd_rate: 0.012 });
    }
});

app.listen(3000, () => console.log("Arrakis Market LIVE at http://localhost:3000"));