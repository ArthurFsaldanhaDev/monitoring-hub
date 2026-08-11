# Monitoring Hub — Guia Rápido

**Versão:** 1.0.34

## 1. Abrindo o sistema

Abra `Monitoring-Hub-1.0.34-Portable.exe` no Windows e aguarde o dashboard.

## 2. Importando empresas

1. Clique em **Baixar modelo Excel**, se precisar do modelo.
2. Clique em **Selecionar arquivo Excel** e escolha um arquivo `.xlsx`, `.xls` ou `.csv`.
3. Clique em **Importar planilha**.

A planilha precisa ter Nome da empresa, CNPJ, API Key e Sistema (`DIMEP` ou `MADIS`). Uma importação substitui a base anterior.

## 3. Puxando status

Clique em **Puxar Status**. Ao terminar, veja os totais de **Comunicando**, **Sem comunicacao** e **Empresas com erro**.

## 4. Identificando problemas

- Use o sino para ver notificações críticas de relógios com mais de 3 dias sem comunicação.
- Nas abas **DIMEP** e **MADIS**, use **Sem comunicacao** para localizar empresas com falhas.
- Use **Buscar empresa** para procurar por nome ou CNPJ.

## 5. Abrindo uma empresa

Clique no card da empresa. Use **Todos**, **Comunicando** e **Sem comunicacao** para filtrar os relógios.

## 6. Pesquisando um relógio

1. No lado direito do modal, clique na lupa.
2. Digite em **Buscar relógio...**.
3. Pesquise por nome, código ou número de fabricação.

A busca não diferencia maiúsculas/minúsculas ou acentos. Campo vazio recolhe após 5 segundos; use **Limpar** ou **Escape** para limpar a pesquisa.

## 7. Layout e exportação

Ao lado da lupa, o ícone de grade alterna a visualização normal/compacta. O ícone de download abre:

- **Exportar imagem — Pequeno**;
- **Exportar imagem — Médio**;
- **Exportar imagem — Grande**.

As imagens são salvas em **Downloads**. Listas grandes podem ser divididas em várias imagens automaticamente.

## 8. Ajustando zoom

- **Ctrl + roda do mouse:** aumenta ou diminui o zoom.
- **Ctrl + 0:** volta para 100%.
- Limites: 75% a 175%.

## 9. Janela e bandeja

Em **Configuracoes do Aplicativo**, você pode ativar **Inicializar com Windows** e **Rodar em segundo plano**. Com a segunda opção ativa, o `X` oculta o aplicativo na bandeja; use **Sair** no menu da bandeja para encerrar.

## 10. Atalhos principais

| Atalho | Ação |
| --- | --- |
| Ctrl + roda do mouse | Ajusta o zoom |
| Ctrl + 0 | Restaura 100% |
| Escape com pesquisa preenchida | Limpa a pesquisa |
| Escape sem pesquisa preenchida | Fecha o modal |

Para instruções detalhadas e solução de problemas, consulte [MANUAL_DO_USUARIO.md](MANUAL_DO_USUARIO.md).
