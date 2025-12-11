from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os

app = Flask(__name__, static_folder='.')
CORS(app) # Permite conexiones desde cualquier lugar

# --- BASE DE DATOS EN MEMORIA ---
estado = {
    "lastID": "",
    "lastName": "---",
    "lastNIT": "---",
    "authorized": False,
    "progress": 0,
    "pumpActive": False,
    "targetAmount": 0
}

USUARIOS = {
    "A1-B2-C3-D4": {"nombre": "Juan Perez", "nit": "1234567"},
    "BB5847C": {"nombre": "Pablo Escobar", "nit": "6842560"}
}

# --- RUTAS WEB (HTML/JS/CSS) ---
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

# --- API ESP32 Y FRONTEND ---

@app.route('/status', methods=['GET'])
def get_status():
    return jsonify(estado)

@app.route('/check_pump', methods=['GET'])
def check_pump():
    # Lógica de simulación de carga si la bomba está activa
    if estado["pumpActive"]:
        estado["progress"] += 5
        if estado["progress"] >= 100:
            estado["progress"] = 100
            estado["pumpActive"] = False
    
    return jsonify({"active": estado["pumpActive"], "amount": estado["targetAmount"]})

@app.route('/api/rfid', methods=['POST'])
def receive_rfid():
    data = request.json
    uid = data.get('uid')
    print(f"📡 NUBE: Tarjeta recibida: {uid}")
    
    estado["lastID"] = uid
    estado["progress"] = 0
    
    if uid in USUARIOS:
        user = USUARIOS[uid]
        estado["lastName"] = user["nombre"]
        estado["lastNIT"] = user["nit"]
        estado["authorized"] = True
    else:
        estado["lastName"] = "Desconocido"
        estado["lastNIT"] = "---"
        estado["authorized"] = False
        
    return jsonify({"status": "received"})

@app.route('/reset', methods=['POST'])
def reset():
    estado["authorized"] = False
    estado["lastID"] = ""
    estado["lastName"] = "---"
    estado["progress"] = 0
    estado["pumpActive"] = False
    return jsonify({"ok": True})

@app.route('/send_amount', methods=['POST'])
def send_amount():
    data = request.json
    estado["targetAmount"] = data.get('amount')
    estado["progress"] = 0
    estado["pumpActive"] = True
    print(f"⛽ NUBE: Orden de carga {estado['targetAmount']} Bs.")
    return jsonify({"ok": True})

if __name__ == '__main__':
    # Render asigna el puerto automáticamente en la variable de entorno PORT
    port = int(os.environ.get('PORT', 5000))

    app.run(host='0.0.0.0', port=port)
