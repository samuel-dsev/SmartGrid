# Fluxo · Laboratório de Smart Grid

Simulador local em português para o TCC da ETEC. Uma casa recebe um sinal de preço e escolhe quando iniciar a lavadora. O experimento compara a mesma residência sob a mesma Tarifa Branca, antes e depois do agendamento.

## Executar no Windows

1. Use um computador com Python de 64 bits e o iniciador `py`. O projeto foi testado com Python 3.14 no Windows.
2. Abra **iniciar.cmd**. Na primeira execução em um computador novo, o iniciador cria o ambiente `.venv` e baixa as dependências. Para levar a outro notebook, copie o projeto sem a pasta `.venv` e execute o iniciador uma vez com internet.
3. O navegador abre o painel local. Mantenha o terminal aberto durante a apresentação e use Ctrl+C para encerrar. Para apresentar offline, faça a primeira instalação e o ensaio no próprio computador da banca.

O servidor escuta em `127.0.0.1:8765`. Caso outro aplicativo ocupe a porta, execute `iniciar.cmd --port 8766`. O sistema usa arquivos locais para o circuito, os exemplos, os gráficos e a fonte tipográfica. Os links bibliográficos são opcionais.

### Executar pelo terminal

No PowerShell, a partir da pasta SmartGrid, para instalação manual e execução:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe simular.py
```

Para executar os testes, na mesma pasta:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

## Roteiro para a banca · 3 minutos

A [imagem do painel em tela cheia](apresentacao/painel.png) pode ser usada nos slides ou como apoio no dia da apresentação.

| Tempo | Ação | O que observar |
|---|---|---|
| 0:00 | Abrir **Noite flexível** e clicar em **Tela cheia**. | A lavagem habitual começa às 18h. O morador aceita terminá-la até 24h. |
| 0:40 | Mostrar **Horários avaliados** e as faixas no gráfico. | Entre cinco inícios possíveis, 22h é o mais barato. O ciclo completo cabe antes de 24h. |
| 1:15 | Alternar entre **Potência** e **Tensão**. | A demanda máxima e a queda de tensão mudam com o horário. A energia consumida pela casa permanece em 6 kWh. |
| 2:00 | Escolher **Prazo curto**. | Para terminar até 20h, a lavadora precisa começar às 18h. A economia cai a zero. |
| 2:30 | Escolher **Sábado em casa**. | Com preço único, adiar o ciclo não traz economia. O algoritmo escolhe o primeiro início permitido. |

Para um teste improvisado, mude o prazo ou o início habitual e clique em **Simular agendamento**. O ciclo habitual inteiro deve caber na janela, pois ele é uma das opções disponíveis. O fim às 24h é permitido. O modelo cobre um único dia.

### Resultados de referência

| Cenário fictício | Horário habitual → escolhido | Custo diário habitual → agendado | Economia |
|---|---|---|---|
| Noite flexível | 18h → 22h | R$ 6,46 → R$ 6,10 | R$ 0,36 (5,6%) |
| Prazo curto | 18h → 18h | R$ 6,46 → R$ 6,46 | R$ 0,00 |
| Sábado em casa | 18h → 18h | R$ 4,20 → R$ 4,20 | R$ 0,00 |

A lavadora consome 0,24 kWh na primeira hora e 0,12 kWh na segunda. Na noite flexível, a conta manual da economia é **0,36 kWh × (R$ 1,70 − R$ 0,70)/kWh = R$ 0,36**. Geração de energia, tributos, bandeiras, iluminação pública e custo de disponibilidade estão fora do cálculo da fatura. O objetivo de otimização é o custo diário. A tensão e o pico são observações do fluxo de potência.

## Origem dos parâmetros

Todos os valores de entrada são didáticos. As referências abaixo orientam a ordem de grandeza.

| Parâmetro | Referência pesquisada | Valor adotado |
|---|---|---|
| Consumo da casa | Brasil, dezembro de 2025, média residencial de 178,4 kWh/mês. [EPE, análise do 4º trimestre, p. 19](https://www.epe.gov.br/sites-pt/areas-de-atuacao/energia-eletrica/WorkshopCOPAM/%5BEPE%5D%20Mercado_Consumo_IV%20TRI%202025%20COPAM_03-2026.pdf#page=19) | 6 kWh num dia de lavagem, dos quais 5,64 kWh pertencem às cargas fixas. A distribuição horária é sintética. |
| Lavadora | Registros de 0,320 kWh/ciclo e 0,430 kWh/ciclo para dois modelos. [Inmetro, registro 001903/2023](https://registro.inmetro.gov.br/consulta/detalhe.aspx?NumeroRegistro=001903%2F2023&pag=1) | 0,36 kWh por ciclo. Duração e divisão em duas horas escolhidas para o experimento. |
| Preços | Exemplo B1 residencial Cemig, bandeira verde, com valores aproximados de R$ 0,75, R$ 1,15 e R$ 1,73 por kWh. [Cemig, tarifas](https://www.cemig.com.br/valores-e-tarifas/tarifas-vigentes/) | R$ 0,70 fora de ponta, R$ 1,10 no intermediário e R$ 1,70 na ponta. |
| Postos horários | Três postos nos dias úteis. Fins de semana e feriados nacionais têm tarifa fora de ponta. Os horários reais dependem da distribuidora. [ANEEL, Tarifa Branca](https://www.gov.br/aneel/pt-br/assuntos/tarifas/entenda-a-tarifa/tarifa-branca) | Ponta das 18h às 21h. Intermediário das 17h às 18h e das 21h às 22h. As horas indicam o início dos intervalos. |

## Arquitetura e modelo elétrico

- **Domínio** em `smartgrid/model.py`. Define o perfil, os preços e as restrições. Enumera todos os inícios viáveis e mantém o mais cedo em caso de empate. Calcula o custo em aritmética inteira antes da conversão para reais.
- **Rede** em `smartgrid/residencia.dss` e `smartgrid/grid.py`. O OpenDSSDirect.py incorpora o motor comunitário DSS-Extensions. Para cada perfil, o adaptador reinicia o circuito e resolve 24 fluxos de potência independentes. Lê potência ativa no terminal da carga e magnitude de tensão na barra da casa. [Documentação do motor](https://dss-extensions.org/OpenDSSDirect.py/notebooks/Installation.html)
- **Servidor local** em `smartgrid/server.py` e `simular.py`. WSGI da biblioteca padrão do Python. Atende uma requisição por vez, mantendo as duas séries de cada simulação no mesmo fluxo de execução. Os resultados ficam em memória.
- **Interface** em `web/`. HTML, CSS e JavaScript nativos. Os gráficos em degraus representam os intervalos de uma hora. As tabelas permitem conferir os dados com precisão maior que a dos cartões. Fonte Inter distribuída localmente com sua licença em `web/fonts/OFL.txt`.

O circuito representa uma fonte monofásica equivalente de 220 V a 60 Hz, um ramal de 30 m com resistência equivalente de laço de 2,8 Ω/km e reatância de 0,16 Ω/km, e uma carga de potência constante com fator de potência 0,95. São hipóteses de modelagem para uma casa fictícia. Em cada hora, a potência é a média do intervalo, o que suaviza picos instantâneos de eletrodomésticos. Custos usam a energia na residência, sem acrescentar perdas do ramal. A simulação cobre um dia de uso e não prevê economia mensal.

## Reproduzir e adaptar

Edite `BASE_W`, `CYCLE_W`, `PRICE_CENTS` e `EXAMPLES` em `smartgrid/model.py` para criar novas hipóteses. A interface e o roteiro apresentados aqui usam o ciclo didático de duas horas. Se mudar o equipamento, revise também os textos metodológicos, a seleção de horários e os resultados de referência. Os testes verificam as fronteiras da janela, o desempate, as contas manuais, o consumo e a leitura do motor elétrico.
