const LLM_API_KEY = "sk-bf725748416143d88b7ea444d68f0c90";
const LLM_MODEL = "llama3.2-vision:latest";
const LLM_API_URL = "https://chat.ivislabs.in/api/chat/completions";

const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menuBtn');
const chatWindow = document.getElementById('chatWindow');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const voiceBtn = document.getElementById('voiceBtn');
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const newChatBtn = document.getElementById('newChat');
const deleteHistoryBtn = document.getElementById('deleteHistory');
const autoVoiceToggle = document.getElementById('autoVoice');
const darkModeToggle = document.getElementById('darkModeToggle');

// Hamburger menu toggle
menuBtn.onclick = ()=> sidebar.classList.toggle('hidden');

// Dark mode
darkModeToggle.onchange = ()=>{
  document.body.classList.toggle('dark-mode', darkModeToggle.checked);
  document.querySelectorAll('.chat-window, .sidebar, header, .chat-input').forEach(el=>{
    el.style.backgroundColor = darkModeToggle.checked ? '#1e1e2e' : '';
  });
}

// New chat
newChatBtn.onclick = ()=> chatWindow.innerHTML='';

// Delete history
deleteHistoryBtn.onclick = ()=> chatWindow.innerHTML='';

// Send chat
sendBtn.onclick = ()=>{
  const code = chatInput.value.trim();
  if(!code) return;
  appendMessage('user', code);
  chatInput.value='';
  sendToLLM(code);
}

// Upload PDF/TXT
uploadBtn.onclick = ()=> fileInput.click();
fileInput.onchange = (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  appendMessage('user', `Uploaded: ${file.name}`);
  const reader = new FileReader();
  reader.onload = ()=> sendToLLM(reader.result);
  reader.readAsText(file);
}

// Voice input
voiceBtn.onclick = ()=>{
  if(!('webkitSpeechRecognition' in window)) return alert('Speech not supported');
  const recognition = new webkitSpeechRecognition();
  recognition.lang='en-US';
  recognition.start();
  recognition.onresult = (event)=>{
    const text = event.results[0][0].transcript;
    appendMessage('user', text);
    sendToLLM(text);
  }
}

// Append messages with Copy button
function appendMessage(sender,text){
  const div = document.createElement('div');
  div.classList.add('chat-message',sender);

  div.innerHTML=`
    <div class="bubble">${text.replace(/\n/g,'<br>')}</div>
    <div class="meta">
      ${sender==='user'?'You':'Bot'} · ${new Date().toLocaleTimeString()}
      <button class="copyBtn">📋 Copy</button>
    </div>
  `;

  div.querySelector('.copyBtn').onclick = ()=>{
    navigator.clipboard.writeText(text)
      .then(()=> alert('Copied!'))
      .catch(()=> alert('Failed to copy'));
  }

  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// LLM API call
async function sendToLLM(code){
  try{
    const res = await fetch(LLM_API_URL,{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'Authorization': `Bearer ${LLM_API_KEY}`
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        messages:[
          {role:"system",content:"You are an expert code explainer. Explain code line by line."},
          {role:"user",content:code}
        ]
      })
    });
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if(content){
      appendMessage('bot', content);
      if(autoVoiceToggle.checked) speakText(content);
    }else appendMessage('bot','⚠️ No explanation received');
  }catch(e){
    console.error(e);
    appendMessage('bot','❌ Error fetching explanation');
  }
}

// Speech output
function speakText(text){
  if(!('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  window.speechSynthesis.speak(utter);
}
