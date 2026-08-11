# Monitoring Hub

## Manual do Usuário

**Versão documentada:** 1.0.34
**Data da documentação:** 11/08/2026

---

## 1. Visão geral

O Monitoring Hub é um aplicativo local para acompanhar, por empresa, a comunicação de relógios de ponto integrados aos sistemas **DIMEP** e **MADIS**.

O fluxo de trabalho usual é:

1. Abrir o aplicativo.
2. Importar ou conferir a base de empresas.
3. Clicar em **Puxar Status**.
4. Consultar os indicadores e os cards das empresas.
5. Abrir uma empresa para ver os relógios.
6. Filtrar, pesquisar e, se necessário, exportar a lista como imagem.

O Monitoring Hub não faz uma consulta às integrações externas automaticamente quando é aberto. A consulta é iniciada pela ação **Puxar Status**.

---

## 2. Requisitos e preparação

- Use Windows.
- Utilize a versão portable: `Monitoring-Hub-1.0.34-Portable.exe`.
- Não é necessário instalar o aplicativo para utilizá-lo.
- Para importar empresas, tenha uma planilha `.xlsx`, `.xls` ou `.csv` preparada.
- Para consultar o status, a máquina precisa ter conectividade com os serviços configurados para as empresas. As credenciais são fornecidas na planilha e não são exibidas no painel.

> **Atenção:** uma nova importação substitui a base de empresas existente no aplicativo. Confirme o arquivo antes de importar.

---

## 3. Iniciando o Monitoring Hub

1. Localize `Monitoring-Hub-1.0.34-Portable.exe`.
2. Dê duplo clique no arquivo.
3. Aguarde a abertura da janela principal. Em equipamentos com antivírus ou com disco mais lento, a primeira abertura pode levar alguns instantes.

O aplicativo inicia os componentes locais necessários e apresenta o dashboard. Empresas já importadas anteriormente permanecem disponíveis entre aberturas; resultados de status não são mantidos como histórico.

---

## 4. Conhecendo a interface

### Cabeçalho

O cabeçalho mostra **Clock Monitoring Hub**, uma descrição do painel, o estado do ambiente local e o horário atual.

### Importação de empresas

No painel **Base de Dados**, use:

- **Baixar modelo Excel** para obter uma planilha modelo;
- **Selecionar arquivo Excel** para escolher a planilha;
- **Importar planilha** para carregar a base.

O mesmo painel mostra os totais de empresas, empresas DIMEP, empresas MADIS e **Ultima atualizacao**.

### Operação

O painel **Operacao** apresenta os totais de relógios:

- **Comunicando**;
- **Sem comunicacao**;
- **Empresas com erro**.

Use **Puxar Status** para consultar a situação atual. O ícone de sino abre as notificações críticas quando houver alguma.

### Empresas monitoradas

Use as abas **DIMEP** e **MADIS** para alternar o sistema visualizado. Acima dos cards há a busca **Buscar empresa**, os filtros **Todas**, **Sem comunicacao**, **Comunicando** e a ordenação **A-Z**.

---

## 5. Empresas

Cada card de empresa mostra:

- nome da empresa;
- CNPJ;
- indicação visual de status;
- quantidade de relógios ativos;
- resumo de relógios comunicando e sem comunicação, depois de uma consulta.

Antes de consultar, o card mostra **Aguardando consulta** e **Sem status**. Depois da consulta, uma empresa sem falhas aparece como **Todos comunicando**; quando houver falha, aparece **Falha detectada**.

Por padrão, a lista prioriza empresas com maior necessidade de atenção e, dentro do mesmo grupo, usa o nome. O botão **A-Z** alterna para ordenação alfabética.

### Buscar e filtrar empresas

Em **Buscar empresa**, procure por nome ou CNPJ, com ou sem pontuação. A busca respeita a aba DIMEP/MADIS selecionada. Se não houver resultado na aba atual e houver correspondência na outra, o painel pode alternar para a aba que contém a empresa e informar isso na lista.

Os filtros funcionam sobre os dados já exibidos:

- **Todas**: mostra todas as empresas da aba;
- **Sem comunicacao**: mostra empresas com ao menos um relógio sem comunicação;
- **Comunicando**: mostra empresas cujo status está OK e sem relógios sem comunicação.

Clique em um card para abrir seus detalhes. Se ainda não houve consulta, o aplicativo orienta a usar **Puxar Status** primeiro.

---

## 6. Importação de empresas

### Como importar

1. Clique em **Baixar modelo Excel** ou prepare uma planilha com as colunas exigidas.
2. Clique em **Selecionar arquivo Excel**.
3. Escolha um arquivo `.xlsx`, `.xls` ou `.csv`.
4. Clique em **Importar planilha**.
5. Leia a mensagem exibida no painel. Avisos podem indicar linhas ignoradas.

O arquivo pode ter até 10 MB. Linhas incompletas, com sistema inválido ou duplicadas podem ser ignoradas com aviso. Se nenhuma linha válida permanecer, a importação é recusada.

### Colunas da planilha

| Coluna principal | Obrigatória | Descrição | Exemplo seguro |
| --- | --- | --- | --- |
| Nome da empresa | Sim | Nome usado no painel | Empresa Exemplo |
| CNPJ | Sim | Identificador da empresa | 12.345.678/0001-90 |
| API Key | Sim | Credencial da integração | `sua-chave-api` |
| Sistema | Sim | Integração da empresa | DIMEP ou MADIS |

O aplicativo aceita algumas variações conhecidas de cabeçalho. Para reduzir erros, prefira baixar e preencher o modelo fornecido.

> **Segurança:** não compartilhe a planilha de empresas ou suas API Keys em imagens, e-mails ou canais não autorizados.

---

## 7. Puxar Status / atualização

Clique em **Puxar Status** para iniciar a consulta das empresas carregadas. Durante o processamento, o painel mostra **Puxando status...** e a sobreposição de carregamento informa que a consulta está em andamento.

Ao terminar, a mensagem **Status atualizado com sucesso.** é exibida e os totais, cards e detalhes são atualizados. Uma falha em uma empresa não impede que as demais sejam processadas.

Se ainda não houver empresas importadas, a mensagem orienta: **Importe uma planilha antes de puxar o status.**

### Significado dos estados

- **Comunicando / OK**: o relógio está em condição de comunicação conforme os dados retornados e as regras atuais do aplicativo.
- **Sem comunicacao / Falha**: o relógio não está comunicando, apresentou coleta vencida ou a consulta identificou uma falha.
- **Empresas com erro**: empresas cuja consulta não pôde ser concluída normalmente.

O status é uma fotografia da consulta mais recente. Para atualizar a visualização, use **Puxar Status** novamente.

---

## 8. Cards e status das empresas

Após a consulta, confira especialmente:

- **Ativos**: quantidade de relógios ativos retornados para a empresa;
- **Comunicando**: quantidade que está comunicando;
- **Sem comunicacao**: quantidade que exige atenção;
- **Ultima atualizacao**: horário da atualização exibido no dashboard.

Na lista detalhada de relógios, a última coleta é mostrada no horário de Brasília quando estiver disponível. A aplicação considera uma coleta com mais de uma hora como sem comunicação para o status do relógio.

---

## 9. Notificações

O sino no painel **Operacao** sinaliza notificações críticas. Elas são criadas quando há relógios com última coleta há mais de **3 dias (72 horas)**.

O card da notificação usa um nome resumido da empresa e apresenta textos como:

- `1 relógio há mais de 3 dias sem comunicação`;
- `X relógios há mais de 3 dias sem comunicação`.

Clique na notificação para abrir a empresa já filtrada em **Sem comunicacao**. Use o botão `×` da própria notificação para dispensá-la. A dispensa vale para o dia atual neste computador; ela não altera o status do relógio.

Quando não houver alerta, a área de notificações mostra **Nenhuma notificação crítica.**

---

## 10. Detalhes da empresa e relógios

Abra uma empresa clicando em seu card. O modal mostra o nome, CNPJ, total de ativos e horário da atualização.

Cada relógio é apresentado em um card com, quando disponíveis:

- nome;
- **Codigo**;
- **Numero Fabricacao**;
- IP;
- **Ultima Coleta (BRT)**;
- status **OK** ou **Falha**.

Feche o modal pelo botão `×`, clicando fora da janela ou com **Escape** quando não houver uma pesquisa preenchida.

---

## 11. Filtros de relógios

No topo do modal, use:

- **Todos** para mostrar todos os relógios da empresa;
- **Comunicando** para mostrar somente os relógios em comunicação;
- **Sem comunicacao** para mostrar somente os relógios sem comunicação.

Os filtros alteram a lista aberta e também definem quais relógios entram na exportação. A busca de texto é combinada com o filtro ativo para a visualização.

---

## 12. Pesquisa de relógios

À direita dos filtros há um grupo de ações nesta ordem: **lupa de busca**, **Alternar layout** e **Exportar imagem**.

1. Clique na lupa.
2. O campo **Buscar relógio...** aparece expandindo para a esquerda e recebe o foco.
3. Pesquise por nome, código ou número de fabricação.

A pesquisa não diferencia maiúsculas/minúsculas nem exige acentos idênticos. Por exemplo, uma busca sem acento pode encontrar um nome com acento.

### Comportamentos úteis

- Clique em **Limpar** para remover o termo.
- Com texto pesquisado, a busca permanece aberta.
- Com o campo vazio, ele recolhe após 5 segundos sem interação.
- Depois de limpar, a contagem de 5 segundos é iniciada novamente.
- Pressione **Escape** com um termo preenchido para limpar primeiro o campo e manter o modal aberto.
- Ao fechar o modal ou abrir outra empresa, a pesquisa é limpa e volta ao estado recolhido.

> A pesquisa serve apenas para consultar a lista no modal. Ela não reduz a lista enviada para exportação; o filtro **Todos**, **Comunicando** ou **Sem comunicacao** continua sendo aplicado.

---

## 13. Alteração de layout

O botão com ícone de grade, imediatamente após a lupa, alterna a lista de relógios entre visualização normal e compacta. O próprio botão informa por acessibilidade qual layout está ativo e qual será o próximo.

Esse controle muda somente a forma de visualizar os cards no modal. Ele é diferente das opções de layout usadas ao exportar imagens.

---

## 14. Exportação de imagens

No modal de uma empresa com status consultado, clique no ícone de download **Exportar imagem dos relogios**. O menu oferece:

- **Exportar imagem — Pequeno**;
- **Exportar imagem — Médio**;
- **Exportar imagem — Grande**.

Escolha o layout mais adequado à leitura desejada. O layout **Médio** foi pensado para concentrar mais relógios por imagem sem usar o layout Grande completo.

### O que acontece na exportação

- O aplicativo gera a imagem ou as imagens localmente.
- Empresas grandes podem gerar mais de uma imagem.
- A divisão é automática; os cards não são partidos entre páginas e a ordem dos relógios é mantida.
- Os arquivos são salvos em **Downloads**.
- Ao terminar, o aplicativo informa **Imagem salva em Downloads.** ou, quando houver páginas, `X imagens foram salvas em Downloads.`

Enquanto gera, o modal mostra **Gerando imagem...**. Caso a exportação não possa ser concluída, é exibida uma mensagem segura de erro.

> A exportação de imagens está disponível no aplicativo desktop. Na interface aberta apenas no navegador, a mensagem informa que a exportação é disponível apenas no aplicativo desktop.

---

## 15. Zoom da interface

Use **Ctrl + roda do mouse** para aumentar ou diminuir o zoom da interface:

- Ctrl + roda para cima: aumenta;
- Ctrl + roda para baixo: diminui;
- **Ctrl + 0**: retorna exatamente a 100%.

O intervalo permitido é de **75% a 175%**. Use um zoom menor para visualizar mais cards e um zoom maior para facilitar a leitura. Esse atalho afeta a interface do aplicativo, não as imagens exportadas.

---

## 16. Janela, bandeja e inicialização com Windows

Na versão desktop, a barra de título oferece minimizar, maximizar/restaurar e fechar.

Em **Configuracoes do Aplicativo**, há duas opções:

- **Inicializar com Windows**: abre o Monitoring Hub junto com o Windows;
- **Rodar em segundo plano**: faz com que o botão `X` esconda o aplicativo na bandeja em vez de encerrá-lo.

Quando o aplicativo estiver na bandeja, clique duas vezes no ícone para reabrir. No menu da bandeja estão **Abrir Monitoring Hub**, **Ocultar** e **Sair**. Use **Sair** para encerrar o aplicativo quando ele estiver operando em segundo plano.

---

## 17. Mensagens e estados comuns

| Mensagem ou estado | Significado | O que fazer |
| --- | --- | --- |
| Aguardando consulta | Ainda não foi feita consulta para a empresa. | Clique em **Puxar Status**. |
| Sem status | Não há resultado de status carregado. | Consulte o status. |
| Status atualizado com sucesso. | A consulta terminou e o painel foi atualizado. | Revise os cards e os indicadores. |
| Importe uma planilha antes de puxar o status. | Não há empresas carregadas. | Importe uma planilha válida. |
| Selecione um arquivo Excel antes de importar. | Nenhum arquivo foi escolhido. | Use **Selecionar arquivo Excel**. |
| Formato invalido. Use .xlsx, .xls ou .csv. | O formato não é aceito. | Escolha um dos formatos suportados. |
| Nenhuma empresa encontrada para os filtros atuais. | Busca ou filtro não encontrou empresas. | Limpe a busca, altere o filtro ou a aba. |
| Nenhuma notificação crítica. | Não há relógios com alerta crítico pendente. | Nenhuma ação necessária. |
| Gerando imagem... | A exportação está em andamento. | Aguarde a mensagem final. |

---

## 18. Solução de problemas

### Ações do usuário

**O aplicativo não abre**

1. Confirme que o arquivo portable foi copiado por completo.
2. Tente abrir novamente e aguarde alguns instantes.
3. Se continuar falhando, encaminhe o horário do problema e a mensagem exibida ao suporte.

**Nenhuma empresa aparece**

1. Confira as abas **DIMEP** e **MADIS**.
2. Limpe a busca e selecione **Todas**.
3. Se a base estiver vazia, importe a planilha novamente.

**A planilha não é aceita**

1. Baixe o modelo por **Baixar modelo Excel**.
2. Confirme as quatro colunas obrigatórias.
3. Confira se o sistema é `DIMEP` ou `MADIS`.
4. Verifique se o arquivo tem até 10 MB e está em formato aceito.

**Um relógio aparece como Sem comunicacao**

1. Abra a empresa e confira **Ultima Coleta (BRT)** e o status do relógio.
2. Faça uma nova consulta com **Puxar Status**.
3. Se a situação persistir, siga o procedimento operacional da sua equipe para verificar o relógio e a integração.

**A busca de relógios não retorna resultado**

1. Clique em **Limpar**.
2. Selecione **Todos**.
3. Pesquise por parte do nome, código ou número de fabricação.

**Foram geradas várias imagens**

Isso é normal para listas grandes. A aplicação divide a exportação automaticamente para preservar cards inteiros e a ordem dos relógios.

**Não encontrei a imagem exportada**

Abra a pasta **Downloads** do Windows e procure o arquivo mais recente. A mensagem do modal confirma quando o salvamento termina.

**A interface ficou grande ou pequena**

Pressione **Ctrl + 0** para retornar a 100%.

### Para suporte técnico

Informe a versão do aplicativo, o horário do problema, a ação realizada e a mensagem exibida. Não envie API Keys, tokens ou cópias de planilhas com credenciais em canais não aprovados.

---

## 19. Boas práticas de utilização

- Use o modelo de planilha para reduzir erros de importação.
- Confira os avisos após cada importação.
- Faça uma nova consulta antes de tomar uma decisão operacional importante.
- Use os filtros e a busca para localizar rapidamente os relógios relevantes.
- Use o layout Médio quando precisar de uma exportação mais densa para listas grandes.
- Verifique a pasta Downloads após cada exportação.
- Use **Sair** no menu da bandeja quando a opção **Rodar em segundo plano** estiver ativa e for necessário encerrar completamente o aplicativo.

---

## 20. Perguntas frequentes

### Preciso importar a planilha toda vez?

Não. As empresas importadas ficam guardadas localmente e voltam a aparecer ao abrir o aplicativo. Importe novamente quando a base precisar ser substituída ou atualizada.

### O que significa “Sem comunicacao”?

É o estado usado quando o relógio não está em condição de comunicação de acordo com os dados consultados, inclusive quando a coleta está vencida conforme a regra atual do aplicativo.

### Posso pesquisar por código?

Sim. No modal, a busca encontra nome, código e número de fabricação.

### Preciso digitar acentos exatamente como aparecem no nome?

Não. A busca de relógios não diferencia acentos nem maiúsculas/minúsculas.

### Como volto o zoom ao normal?

Pressione **Ctrl + 0**.

### Por que foram geradas várias imagens?

Porque a lista é grande e a aplicação a dividiu automaticamente para manter todos os cards inteiros.

### A pesquisa altera a exportação?

Não. A busca filtra somente a visualização do modal. A exportação respeita o filtro de status ativo.

---

## 21. Versão da documentação

**Versão do software documentada:** 1.0.34

**Commit:** `c538b22bb67199653ee87fd3255abc215570d401`
**Data da documentação:** 11/08/2026
