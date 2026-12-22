const mail = (window.CADERNO_CONFIG || {}).contacto || '', a = document.getElementById('mail');
a.textContent = mail; a.href = 'mailto:' + mail;
