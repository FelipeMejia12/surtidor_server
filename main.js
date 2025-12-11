let last = "—";
let authorized = false;

/*

    DESDE AQUI SE EJECUTA CÓDIGO JAVASCRIPT

    Ejecución cada 600 ms
    Hace una solicitud al servidor para obtener estado actual de sistema
    Actualiza interfaz con la información recibida:
    - lastRead: ID y Nombre de la última tarjeta leida
    - savedUser, savedNIT: Nombre y NIT del usuario autorizado
    - authState: "Autorizado", "No autorizado", "Esperando"

*/

async function pollStatus(){
  try{
    const r = await fetch('/status',{cache:'no-store'});
    const j = await r.json();
    last = j.lastID ? (j.lastID + " · " + (j.lastName||"")) : "—";
    document.getElementById('lastRead').textContent = last;
    document.getElementById('savedUser').textContent = j.lastName || "—";
    document.getElementById('savedNIT').textContent = j.lastNIT || "—";
    authorized = !!j.authorized;
    document.getElementById('authState').textContent = authorized ? "Autorizado" : (j.lastID ? "No autorizado" : "Esperando");
    document.getElementById('alertBox').style.display = (j.authorized ? 'none' : (j.lastID ? 'block' : 'none'));
    let p = j.progress|0;
    p = Math.max(0, Math.min(100, p));
    document.getElementById('meter').style.width = p + '%';
    document.getElementById('pct').textContent = p;
  }catch(e){}
}
setInterval(pollStatus,600);
pollStatus();

const amountInput = document.getElementById('amountInput');

/*
    Esto controla el teclado numérico digital
*/
document.getElementById('keypad').addEventListener('click', e=>{
  if(!e.target.classList.contains('key')) return;
  const v = e.target.textContent.trim();
  if(v === '⌫'){ amountInput.value = amountInput.value.slice(0,-1); return; }
  if(v === '.' && amountInput.value.includes('.')) return;
  amountInput.value += v;
});

document.getElementById('del').addEventListener('click', ()=>{ amountInput.value = amountInput.value.slice(0,-1); });

document.getElementById('simulateOk').addEventListener('click', async ()=>{
  await fetch('/force_authorize',{method:'POST'});
});

document.getElementById('startFuel').addEventListener('click', async ()=>{
  const r = await fetch('/status',{cache:'no-store'}); const j = await r.json();
  if(!j.authorized){ alert("Tarjeta no autorizada. Se ha disparado alerta."); return; }
  alert("Usuario autorizado: ingresa la cantidad y presiona Enviar a bomba.");
});

document.getElementById('resetBtn').addEventListener('click', async ()=>{ await fetch('/reset',{method:'POST'}); });

/*
      Esta es la lógica de envio de datos usando método POST
*/

document.getElementById('sendAmount').addEventListener('click', async ()=>{
    const val = amountInput.value.trim();
    if(!val){ alert("Ingresa una cantidad válida."); return; }
    const resp = await fetch('/send_amount', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({amount: val})
    });
    const j = await resp.json();
    if(j.ok){ alert("Cantidad enviada: " + val); amountInput.value=''; }
    else alert("Error al enviar");
});