# PPO

Versão para a internet das planilhas PPO (Programa Prático de Otimização), de Manoel Garcia Neto (FMVA Araçatuba, Unesp). Calcula a idade de maior lucro de frangos de corte, poedeiras (ovos vendidos por kg ou por dúzia), suínos e bovinos de corte e de leite e compara de três a vinte cenários. O frango pode ser vendido vivo, em carcaça ou em partes, com os rendimentos por linhagem do PPFR (`engine/cortes.js`, o mesmo arquivo dos dois sites: uma correção em um deve ir para o outro). Em português, inglês e espanhol.

Site: https://ppo-otimizacao.github.io/

HTML, CSS e JavaScript, sem dependências. Os cálculos são feitos no navegador e os dados não são enviados.

Suínos e bovinos seguem o mesmo método, com dados publicados, e não fazem parte das planilhas originais. Os exemplos são gerados por `node tools/animais.mjs`, que traz as fontes.

Curvas: o ajuste padrão é o da planilha (`engine/fit.js`, NT de maior R²), entre as NT com sentido biológico: nunca caem, não ficam negativas e a mortalidade não passa de 100% (`lifelike`, em `engine/curvas.js`). Se nenhuma NT servir, é usada a curva flexível. `engine/curvas.js` traz outras 17, usadas quando escolhidas; as de ovos e leite são a integral das curvas diárias. `engine/plano.js` e `js/ferramentas.js` são o Planejamento. `engine/projecao.js` é a aba Projetar: depois da última idade calculada, peso e produção seguem a média das curvas de crescimento e de produção, a partir do valor da página, e ração e mortalidade seguem a curva flexível; a faixa reúne a diferença entre as curvas e o erro medido ao esconder as últimas idades. `js/arquivo.js` salva e abre o Excel; `js/planilha.js` é o mesmo arquivo do PPM, com limites maiores.

Curva flexível (`engine/flexivel.js`): spline penalizada com restrição de forma (SCAM; Pya e Wood, 2015). O ganho diário nunca é negativo e muda de direção uma só vez: sobe e desce em peso, produção e consumo; desce e sobe na mortalidade. A suavização vem do REML (Wood, 2011), com inclinação aleatória de cada repetição longitudinal (GAMM), ou da menor perda em dinheiro. A tabela Comparar todas as curvas e a opção Menor perda usam validação cruzada em dinheiro: idades (ou repetições inteiras) ficam fora do ajuste e o erro é multiplicado pelo valor de uma unidade naquela idade. Curvas que caem ou que não descrevem as fases ficam no fim e não são escolhidas. O AICc permanece somente no teste estatístico (`engine/comparar.js`), para medir o erro: em simulações com 8 a 10 pesagens, GCV e validação cruzada deram erros-padrão muito maiores que a variação real.

Dados repetidos: a mesma idade em várias linhas (transversais) entra inteira na curva; cada box ou animal acompanhado (longitudinais) ocupa três colunas da tabela e tem curva e lucro próprios. `arrange`, em `js/parse.js`, reconhece as formas de colar do Excel.

Cada programa tem dois exemplos na lista Abrir um exemplo. O escolhido entra no lugar dos cenários da página. O segundo traz: frango em aviário convencional e climatizado (tese de Freitas, 2025), Hy-Line W-80 e Brown, PIC337 e TN Tempo, novilha zebuína e cruzado castrado (BR-CORTE 2023), Girolando e Jersey. São gerados por `node tools/exemplos.mjs`, que traz as fontes.

Preços de mercado por estado: `js/mercado.js` lê as cotações do site PPFR (`dados/mercado.json`, atualizado aos sábados pelo repositório `ppfr-racoes`) e converte milho, farelo e óleo de soja em preço de ração por fase, com a composição das rações do exemplo. As fontes e o método estão nos comentários.

Dados em tempo real: `js/link.js` lê um link informado pelo usuário (planilha Google, CSV ou JSON) ao abrir a página e a cada minuto, e é o mesmo arquivo do PPFM e do PPM: uma correção em um deve ir para os outros. `js/linkbox.js` é a janela. O botão e o estado do link aparecem no painel lateral e em Dados do lote (`drawFeed`). Cada cenário pode ter o seu link, que fica somente no navegador e não entra no Excel nem em Copiar link.

Para abrir no computador:

    python3 -m http.server 8791 --bind 127.0.0.1

Depois, acesse http://127.0.0.1:8791/.
