# Caderno de Despesas

App de finanças pessoais em português: despesas, receitas, contas, orçamentos e investimentos. Funciona no telemóvel e no computador, com ou sem internet, e cifra os dados antes de os enviar.

> **Em fase de testes, só por convite.** Quem não tiver convite pode ver o código, mas não consegue criar conta.

## O que faz

- **Saldo da conta principal:** abre nele, com a variação desde ontem, os últimos movimentos, o que vem a seguir e o que está por confirmar.
- **Registo por escrito:** escreves «ontem 34 mercearia» e a app preenche valor, dia, conta e categoria.
- **Contas e transferências:** saldos por conta, incluindo cartão refeição e dinheiro.
- **Cartões de crédito:** quanto deves, o que resta do limite e o próximo pagamento, pago por inteiro ou em parte. A compra é o gasto e o pagamento é uma transferência. Não calcula juros nem prestações.
- **Gastos:** por conta, categoria e sítio, por mês ou por ano, com um calendário em que cada dia enche conforme o que gastaste.
- **Planear:** previsão do saldo, «E se eu gastar hoje…», orçamentos com aviso e fixas (subscrições, contas, receitas e transferências), semanais, de 2 em 2 semanas, mensais ou anuais.
- **Despesas partilhadas:** divide com amigos e vê quem deve a quem.
- **Investimentos:** posições, custo e ganhos.
- **Extratos em PDF:** importa da Trade Republic, da Revolut e do ActivoBank, e tenta ler os de outros bancos que mostrem o saldo em cada linha. O PDF é lido no dispositivo e não é enviado.
- **Colar movimentos:** para extratos que a app não lê, recibos ou listas, com instruções para uma IA preparar o texto. Nada é registado sem confirmação.
- **Cópias de segurança:** exporta e importa tudo num ficheiro JSON.

## Instalar no telemóvel

- **iPhone:** abre o link no Safari > Partilhar > Adicionar ao ecrã principal.
- **Android:** abre o link no Chrome > menu > Instalar app.

Entra na conta já dentro da app instalada.

## Privacidade e segurança

- Contas, valores, sítios, categorias e notas são cifrados no dispositivo (AES-256-GCM) antes de seguirem para a base de dados.
- A palavra-passe nunca é enviada. O servidor recebe um código derivado dela (PBKDF2 e HKDF), que não permite decifrar os dados.
- Cada pessoa só tem acesso às suas linhas na base de dados (Row Level Security).
- Não há publicidade nem ferramentas de análise.

**Limites:**

- Quem gere o projeto vê os emails, quando a app é usada, em que meses há registos e quantos são, aproximadamente.
- A cifra é feita pelo código desta página, por isso é preciso confiar em quem o publica.
- A cópia local no dispositivo e os ficheiros exportados não são cifrados pela app.
- **Sem a palavra-passe e sem o código de recuperação, ninguém consegue recuperar os dados da base de dados.**

O código não passou por uma auditoria de segurança independente. Mais informação na [página de privacidade](privacidade.html).

## Como está feito

HTML, CSS e JavaScript, sem framework nem passo de compilação. A base de dados e as contas de utilizador estão no [Supabase](https://supabase.com).

| Ficheiro | Para que serve |
|---|---|
| `index.html`, `app.css` | Página e aspeto |
| `core.js` | Cálculos: saldos, totais, orçamentos, investimentos |
| `importer.js` | Leitura dos extratos bancários |
| `store.js` | Gravação no dispositivo e fila de envio |
| `nuvem.js` | Contas de utilizador, cifra e ligação ao Supabase |
| `ui.js` | Interface |
| `sw.js`, `manifest.webmanifest` | Instalação e uso sem internet |
| `config.js` | Endereço e chave pública do projeto Supabase |

A chave em `config.js` é a *publishable*, feita para ser pública. Quem protege os dados são as regras da base de dados e a cifra.

## Problemas e sugestões

Usa o contacto na página de privacidade. **Nunca envies a palavra-passe, o código de recuperação nem ficheiros de cópia de segurança**, sobretudo em Issues, que são públicas.

## Bibliotecas usadas

[supabase-js](https://github.com/supabase/supabase-js) (MIT), [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0) e os tipos de letra Instrument Sans e Schibsted Grotesk (SIL OFL 1.1).
