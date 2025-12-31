let microbitDevice = null;
let uartRx = null;
let uartTx = null;
let ledOn = false;
let pumpOn = false;
let servo1 = false;
let hasNotification = false;
let notifications = []; 

// Variables to prevent repeated notifications
let notified = {
    temperature: false,
    lighting: false,
    humidity: false
};

// Current values
let currentValues = {
    humidity: null,
    lighting: null,
    temperature: null
};

// DOM elements
const lightEl = document.getElementById("light");
const temperatureEl = document.getElementById("temperature1");
const soilEl = document.getElementById("soil");

const notificationBtn = document.getElementById("notificationBtn");
const notificationList = document.getElementById("notificationList");
const notificationItems = document.getElementById("notificationItems");
const notificationBadge = document.getElementById("notificationBadge");

const ledBtn = document.getElementById("ledBtn");
const pumpBtn = document.getElementById("pumpBtn");
const servoBtn = document.getElementById("servoBtn");

// Connect button
document.getElementById("connectBtn").addEventListener("click", async () => {
    try {
        microbitDevice = await navigator.bluetooth.requestDevice({
            filters: [{ namePrefix: "BBC micro:bit" }],
            optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"]
        });

        const server = await microbitDevice.gatt.connect();
        document.getElementById("status").innerText = "Status: Connected ✅";

        const service = await server.getPrimaryService(
            "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
        );

        const characteristics = await service.getCharacteristics();

        uartRx = characteristics.find(c =>
            c.uuid.toLowerCase() === "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
        );
        uartTx = characteristics.find(c =>
            c.uuid.toLowerCase() === "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
        );

        await uartRx.startNotifications();
        uartRx.addEventListener("characteristicvaluechanged", handleUartData);

    } catch (err) {
        alert("Connection error: " + err);
    }
});

// LED Button
ledBtn.addEventListener("click", async () => {
    if (!uartTx) return;

    if (ledOn) {
        await uartTx.writeValue(new TextEncoder().encode("LED_OFF\n"));
        ledOn = false;
        ledBtn.innerText = "Turn LED ON";
    } else {
        await uartTx.writeValue(new TextEncoder().encode("LED_ON\n"));
        ledOn = true;
        ledBtn.innerText = "Turn LED OFF";
    }
});

// Pump Button
pumpBtn.addEventListener("click", async () => {
    if (!uartTx) return;

    if (pumpOn) {
        await uartTx.writeValue(new TextEncoder().encode("PUMP_OFF\n"));
        pumpOn = false;
        pumpBtn.innerText = "Turn Pump ON";
    } else {
        await uartTx.writeValue(new TextEncoder().encode("PUMP_ON\n"));
        pumpOn = true;
        pumpBtn.innerText = "Turn Pump OFF";
    }
});

// Servo Button
servoBtn.addEventListener("click", async () => {
    if (!uartTx) return;

    if (servo1) {
        await uartTx.writeValue(new TextEncoder().encode("SERVO_0\n"));
        servo1 = false;
        servoBtn.innerText = "Open the vent";
    } else {
        await uartTx.writeValue(new TextEncoder().encode("SERVO_90\n"));
        servo1 = true;
        servoBtn.innerText = "Close the vent";
    }
});

// Notification functions
function addNotification(message) {
    notifications.push({
        id: Date.now(),
        message: message,
        timestamp: new Date()
    });
    updateNotificationUI();
    setNotificationState(true);
}

function updateNotificationUI() {
    notificationItems.innerHTML = '';
    if (notifications.length > 0) {
        notificationBadge.textContent = notifications.length > 99 ? '99+' : notifications.length;
        notificationBadge.classList.add('show');
    } else {
        notificationBadge.classList.remove('show');
    }

    if (notifications.length === 0) {
        notificationItems.innerHTML = '<div class="notification-empty">No notifications</div>';
        return;
    }

    notifications.forEach(notif => {
        const item = document.createElement('div');
        item.className = 'notification-item';
        item.innerHTML = `
            <div>${notif.message}</div>
            <small style="color: #888; font-size: 11px;">${notif.timestamp.toLocaleTimeString()}</small>
        `;
        notificationItems.appendChild(item);
    });
}

function setNotificationState(hasNotif) {
    hasNotification = hasNotif;
    if (hasNotif) {
        notificationBtn.classList.add("has-notification");
    } else {
        notificationBtn.classList.remove("has-notification");
    }
}

// Toggle notification list
notificationBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    notificationList.classList.toggle("show");
});

document.addEventListener("click", (e) => {
    if (!notificationBtn.contains(e.target)) {
        notificationList.classList.remove("show");
    }
});

// Handle UART data
function handleUartData(event) {
    const value = new TextDecoder().decode(event.target.value).trim();

    if (value.startsWith("LIGHT:")) {
        const lightValue = parseFloat(value.split(":")[1]);
        lightEl.innerText = "Ambient Light: " + value.split(":")[1];
        currentValues.lighting = lightValue;

        if (lightValue < 10 && !notified.lighting) {
            addNotification("💡 Low ambient light detected: " + lightValue);
            notified.lighting = true;
        } else if (lightValue >= 10) {
            notified.lighting = false;
        }
    }

    if (value.startsWith("TEMP:")) {
        const tempValue = parseFloat(value.split(":")[1]);
        temperatureEl.innerText = "Temperature: " + value.split(":")[1] + " °C";
        currentValues.temperature = tempValue;

        if (tempValue < 20 && !notified.temperature) {
            addNotification("🌡️ Low temperature detected: " + tempValue + "°C");
            notified.temperature = true;
        } else if (tempValue >= 20) {
            notified.temperature = false;
        }
    }

    if (value.startsWith("SOIL:")) {
        const moisture = parseFloat(value.split(":")[1]);
        soilEl.innerText = "Soil Moisture: " + value.split(":")[1];
        currentValues.humidity = moisture;

        if (moisture < 15 && !notified.humidity) {
            addNotification("💧 Low soil moisture detected: " + moisture + "%");
            notified.humidity = true;
        } else if (moisture >= 15) {
            notified.humidity = false;
        }
    }
}
