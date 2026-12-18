# TRIBO · Atualização do design da Expansão 03

## Correção em execução

A ficha do Campeão usa oito posições de artefatos e as duas mãos. A mochila e a loja mostram o estoque ativo com essas mesmas categorias. As 95 definições legadas mapeadas de vestuário e as 34 referências de acessórios antigos têm equivalentes do Acervo. O mesmo resolvedor trata os equipamentos gerados dinamicamente nos saques, em baús e expedições e na entrega central de recompensas. Missões, recursos, tarefas e receitas continuam com as mesmas fontes válidas. Os personagens iniciais já usam apenas arma e escudo, conforme a classe.

| Posição antiga | Posição ativa |
|---|---|
| Cabeça | Tiara |
| Peitoral | Tesseracto |
| Braços | Runa |
| Luvas | Orbe |
| Pernas | Talismã |
| Botas | Pedra |
| Capa e Amuleto | Colar |
| Anel 1 e Anel 2 | Anel |

Cada instância convertida conserva o ID, data, origem, raridade, nível, valor, atributos, modificadores, forja, gema e favorito. A definição ativa usa `exp03-equivalente-<ID anterior>`. Os artefatos do Acervo são universais por nível e guardam a classe antiga nos metadados de procedência. A forja e a troca de gemas continuam disponíveis nos artefatos equivalentes que já aceitavam essas operações. Seus ícones indicam o novo encaixe. O laboratório de arte e a tabela histórica preservam o material de referência do projeto.

O estoque convertido preserva os preços de compra e revenda. A loja vende também as famílias I–III para alimentar a evolução com Elara. A fusão usa suas receitas regulares, sem consumir automaticamente variantes equivalentes com atributos, melhorias ou gemas próprios. O nível e o valor de revenda continuam calculados no servidor. No combate, o artefato equivalente sempre toma o lugar da peça antiga sorteada. `TRIBO_ARTIFACT_DROP_RATE` agora controla um prêmio **adicional** das famílias regulares, com valor padrão zero. A equivalência permanente independe dessa flag. Essência de Luz e Moedas Rúnicas continuam acessíveis nos chefões elegíveis enquanto Elara estiver habilitada.

As sete abas da loja independente estão ativas para o catálogo atual. Cada aba filtra compra e venda. Livros de habilidades mantêm uma seção própria e NPCs especializados. Armas inclui os itens da mão secundária. Skins, Kits e Moedas Rúnicas aguardam as ofertas das etapas comerciais.

## Dados, backup e ativação

1. O plano lê o personagem e a recuperação em conjunto. Valida IDs únicos, vínculos, requisitos e metadados da peça antiga. A presença de uma partida multiplayer ativa ou de inconsistência bloqueia o lote. Em colisões, o artefato já equipado tem prioridade. Entre duas peças antigas do mesmo encaixe, vale a ordem da tabela de conversão. A outra instância mantém todos os bônus próprios em mochila ou recuperação e pode voltar a contribuir quando for equipada. Os totais do campeão refletem os novos encaixes. HP e mana atuais são limitados ao respectivo máximo.
2. SQLite cria um arquivo separado `*.antes-equipamentos-*.sqlite` por meio da API nativa de backup, incluindo as alterações do WAL. Depois grava o estado convertido e a pré-imagem de cada revisão em uma transação. A chave do registro é `(owner,migration,source_revision)`. Repetir a operação sobre um save convertido deixa a revisão igual. A tabela `tribo_equipment_backups` é privada ao backend.
3. PostgreSQL requer uma janela coordenada, com servidores antigos sem escrita, partidas encerradas e backup externo restaurado para ensaio. A revisão antiga permanece registrada em `tribo_equipment_backups`. A variável `TRIBO_EQUIPMENT_CUTOVER=1` autoriza a substituição no servidor durante a janela. Se houver estados antigos e a variável estiver desativada, o processo para antes de servir os personagens. A operação bloqueia e valida as linhas, guarda as pré-imagens e confirma o lote em uma transação. A tabela possui RLS e acesso público revogado.
4. Uma falha cancela a transação inteira. A restauração deve ocorrer em banco separado. Só deve substituir o ambiente principal após reconciliar revisões e operações feitas depois da migração. Nunca sobrescrever progresso recente com uma pré-imagem antiga. Os arquivos de backup ficam em área restrita.
5. Para conferir um recorte previamente autorizado, exportar somente as linhas de estado em JSON e executar a simulação. Ela imprime contagens, linhas bloqueadas e ocorrências de deslocamento, sem gravar no banco.

```sh
node --import tsx tools/expansao03/planejar-equipamentos.ts < personagens.json
node --import tsx tools/expansao03/auditoria.ts --mapa | diff - docs/tribo/expansao03/MAPA.csv
```

## Planejamento aprovado pelo proprietário

| Etapa | Escopo |
|---|---|
| 04 · Galeria e guarda-roupa | Forja das Lendas com todas as skins do catálogo, inclusive bloqueadas. Receita própria por componente, lista configurável por classe e coleção, prévia e indicador de conclusão. Componentes virtuais ficam fora dos encaixes e da lista de equipamentos. Somente a skin completa equipada muda a aparência e aplica atributos. |
| 05 · Renderização | Usar a variante completa da skin em todas as poses e manter as armas independentes. |
| 06 · Fabricação | Depositar artefatos e materiais aos poucos. Exibir pedido, estoque livre, reservado, faltante e custo. Bloquear consumo concorrente. Ao fabricar, consumir e registrar o componente na mesma operação. Condicionar desbloqueio à conclusão de todos e priorizar drops dos materiais. |
| 07 · Catálogo comercial | Ofertas de skin completa e lotes opcionais de materiais com preço fixo e conteúdo conhecido. Usar as abas existentes para as novas ofertas. A compra da skin conclui o desbloqueio e devolve reservas ainda abertas à mochila ou recuperação. |
| 08 · Pagamentos em teste | Integração em ambiente de testes, verificação no servidor, entrega idempotente e reconciliação. |

O [GAME_DESIGN](../../../GAME_DESIGN.md) contém as regras de disponibilidade, confirmação, devolução e entrega. A atualização atual cobre a substituição do equipamento e a navegação da loja. A aceitação da Forja das Lendas e do fluxo comercial ocorrerá nas etapas respectivas.

## Verificação e limites

A revisão inclui testes de equivalência, colisão e mochila cheia, revisão de posse, arquivo de backup restaurável, reversão de lote e repetição, além de navegação por toque e mouse. A página de [acompanhamento](STATUS.md) registra os comandos e resultados. A implantação e homologação em PostgreSQL/Supabase e aparelho Android físico estão pendentes. A atualização foi validada em dados locais sintéticos.
