let microbitDevice = null;
let uartRx = null;
let uartTx = null;
let ledOn = false;
let pumpOn = false;
let servo1= false;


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

// LED
document.getElementById("ledBtn").addEventListener("click", async () => {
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

// Pump
document.getElementById("pumpBtn").addEventListener("click", async () => {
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

// ✅ Servo buttons
document.getElementById("servoBtn").addEventListener("click", async () => {
    if (!uartTx) return;
    if (servo1){
    await uartTx.writeValue(new TextEncoder().encode("SERVO_0\n"));
            servo1=false;
        servoBtn.innerText = "move 90";
    }
    else{
            await uartTx.writeValue(new TextEncoder().encode("SERVO_90\n"));
                  servo1=true;
        servoBtn.innerText = "move 0";


    }
});

// document.getElementById("servo90Btn").addEventListener("click", async () => {
//     if (!uartTx) return;
//     await uartTx.writeValue(new TextEncoder().encode("SERVO_90\n"));
// });

function handleUartData(event) {
    const value = new TextDecoder().decode(event.target.value).trim();

    if (value.startsWith("LIGHT:")) {
        light.innerText = "Ambient Light: " + value.split(":")[1];
    }
    if (value.startsWith("TEMP:")) {
        temperature1.innerText = "Temperature: " + value.split(":")[1] + " °C";
    }
    if (value.startsWith("SOIL:")) {
        soil.innerText = "Soil Moisture: " + value.split(":")[1];
    }
}
