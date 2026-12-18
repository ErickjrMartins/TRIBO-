# Migração de vestuário · plano v1

[Auditoria](AUDITORIA.md) · [Mapa por ID](MAPA.csv) · [Contratos](CONTRATOS.md) · [Registro](STATUS.md)

**Registro histórico da Etapa 01.** O proprietário autorizou a substituição definitiva na atualização de design. Para as regras, execução e testes vigentes, consulte [Equipamento unificado](EQUIPAMENTO_UNIFICADO.md). O restante deste documento registra o plano anterior.

**Na Etapa 01, somente simulação.** Identificador reservado `exp03-vestuario-v1`. Nenhum executor de conversão, SQL de alteração ou crédito existe nesta etapa. O único comportamento aprovado para o save atual é preservar todas as peças. Nem a existência de um ID no CSV nem um relatório sem alertas autoriza migração.

## Regra proposta para decisão

Cada linha do CSV liga uma definição legada à proposta **C1**, reposição equivalente de uma peça para cada instância válida. É uma obrigação de reposição individual, indivisível, sem sorteio. Sua unidade de referência é **a própria cópia preservada**, com raridade efetiva, nível, restrição, vetor de atributos antes e depois da forja, gema, valor salvo e revenda efetiva. Sem destino aprovado e equivalência comprovada, a peça segue utilizável no mesmo lugar. Não se cria um segundo item, vale, ouro ou saldo em paralelo. O CSV não introduz IDs jogáveis.

- A chave de posse é o par `owner + Item.id` no ambiente de origem. A mesma definição repetida com IDs distintos conta várias vezes. O mesmo ID repetido dentro de um save bloqueia esse dono. `*` significa que o modelo atual não restringe classe. `variável` requer ler a raridade da instância. `fontePrimaria` não exclui chefes ou baús especiais.
- Para aprovar C1 por ID, o proprietário precisa definir destino ou compensação específica e uma tabela de equivalência versionada. Exigir mesma raridade, acesso sem aumento do requisito, pelo menos a revenda atual e preservação do investimento e da utilidade por classe. Usar `gearResale` para observar a revenda, nunca para presumir o custo pago. Valor monetário sozinho não prova equivalência de atributos. Se não houver histórico de gastos de forja, não inventar reembolso. Simular o conjunto equipado e os limites de HP/MP em cada classe. Qualquer perda ou ganho não aprovado bloqueia o lote.
- Exemplo observado: `armaduras04-guerreiro-aco-luvas` → C1 pendente. A cópia rara equipada continua em Luvas. `wolf-armor` → C1 conforme a raridade salva. `armas03-escudo-aco` é protegido. Ausência de correspondência → quarentena **no relatório**, sem mover o item. Não presumir que qualquer capacete vira tiara ou que anéis deixam de existir.
- Preservar a imagem completa da instância, inclusive `name`, `description`, `class`, `twoHanded`, `origin`, `acquiredAt`, `modifiers`, `stat`, `bonus`, `forgeBase`, `upgrade`, `socket`, `price`, favorito, slot e ordem na recuperação. Campo ausente permanece ausente. Nunca inferir data de aquisição pela hora da auditoria. Em eventual troca, transferir a gema uma vez ou devolvê-la uma vez. Impedir duplicação por resgate.
- Se a mochila estiver cheia, preservar a vaga original nas trocas 1:1. Não retirar peça equipada para forçar encaixe. Aprovar primeiro o novo slot e recalcular a capacidade no estado final. Para excedente já autorizado, usar a recuperação persistente com chave estável, mantendo a posição das entradas prévias e data em registro de aquisição. Se a capacidade não puder ser garantida ou o save já estiver acima do limite, suspender. Nunca vender ou descartar automaticamente.

## Reproduzir o dry-run

Na raiz, Node 24 e dependências do lockfile. A ferramenta [auditoria.ts](../../../tools/expansao03/auditoria.ts) só lê JSON pela entrada padrão ou imprime o mapa. Não inicializa o servidor, não aceita conexão nem opção de aplicação. O teste [expansao03-auditoria.test.ts](../../../tests/expansao03-auditoria.test.ts) usa dados sintéticos e compara o CSV com os catálogos e o saque real.

```sh
node --import tsx --test tests/expansao03-auditoria.test.ts
node --import tsx tools/expansao03/auditoria.ts --mapa | diff - docs/tribo/expansao03/MAPA.csv
node --import tsx tools/expansao03/auditoria.ts --json < personagens.json
```

Preparar **somente em cópia offline autorizada** uma lista JSON de linhas únicas `{owner,revision,state}`, na ordem registrada pelo operador. Consulta de referência: `SELECT owner, revision, state FROM characters ORDER BY owner`. PostgreSQL pode entregar objeto em `state` e SQLite entrega texto JSON. Substituir o dono por pseudônimo estável e distinto por ambiente. Não exportar credenciais, contas, sessões ou chat. Manter o arquivo fora do Git em área restrita e apagá-lo segundo a política do operador. Usar lotes que caibam em memória sem dividir um dono. Validar globalmente que nenhum dono ficou ausente ou repetido.

Exemplo para uma cópia SQLite consistente já restaurada, com Node 24. O índice da linha identifica o jogador apenas nesse recorte.

```sh
node --input-type=module -e '
import { DatabaseSync } from "node:sqlite"
const db = new DatabaseSync(process.argv[1], {readOnly:true})
const rows = db.prepare("SELECT revision,state FROM characters ORDER BY owner").all()
db.close()
console.log(JSON.stringify(rows.map((r,i)=>({...r,owner:String(i+1)}))))
' /caminho/copia.sqlite | node --import tsx tools/expansao03/auditoria.ts --json
```

Saída por linha com revisão, ocupação, capacidade, quantidades por raridade e localização, candidatos e equipamentos protegidos. Pilhas não entram nos totais de equipamentos. A lista de candidatos contém IDs e origem e deve permanecer privada. O relatório não substitui o backup. Retornos:

| Código | Interpretação |
|---|---|
| 0 | Inventário legível sem os alertas cobertos. `approved=false` e zero gravações. |
| 1 | Entrada vazia, estrutura incompatível, JSON inválido, dono repetido ou argumento inválido. Corrigir a exportação antes de contar. |
| 2 | Relatório diagnóstico com pendências. Ex.: atividade, mapa antigo, excesso, duplicata, slot incoerente, metadados ou recuperação inválidos, definição desconhecida. Não usar totais provisórios para compensar. |

A contagem é diagnóstica. O simulador não valida todo o schema do save, não arbitra equivalência econômica e não garante que os jogadores estejam offline. Repetir com o mesmo snapshot e comparar os relatórios. Confirmar contagem na fonte. Comparar a distribuição de raridade, os IDs distintos e os valores agregados antes de aprovar qualquer conversão.

## Execução futura condicionada a autorização separada

1. Congelar branch, aplicação, hash do mapa e dados aprovados. Confirmar ambiente, versão, espaço, operadores e janela sem escrita. Bloquear logins e recompensas concorrentes, drenar partidas, caminhadas e masmorras. Verificar também `tribo_multiplayer`. Nenhuma partida ativa pode conter referências afetadas.
2. Fazer backup consistente e cifrado do banco e guardar checksums, versão e revisões. SQLite com backup nativo incluindo estado do WAL, sem copiar só o arquivo principal aberto. PostgreSQL com snapshot consistente, ponto de restauração e dump. Incluir personagens e estado social do mesmo instante. Restaurar em banco separado e ensaiar a volta antes de qualquer lote. Não reiniciar nem sobrescrever banco ativo.
3. Rodar simulação no clone e reconciliar registros. Separar todos os casos pendentes. Testar primeiro contas sintéticas, depois uma amostra autorizada em homologação isolada. Sem aprovação de cada regra e do backup restaurado, parar.
4. **Ledger proposto, inexistente hoje.** Chave única `(ambiente,migrationId,owner,instanceId)`. Registrar hash de regra, lote, revisão anterior/posterior, instantâneo protegido, ID de destino, justificativa, local, valor, raridade, data UTC e estado. Na transação por dono, reler e conferir revisão e hash. Se a mesma chave já concluiu com a mesma regra, devolver o resultado sem conceder de novo. Divergência exige revisão. Repetição após reversão não reaplica. Usar novo plano aprovado para outra tentativa.
5. Reaproveitar o controle de revisão de `server/index.ts` e o padrão transacional de `server/social-store.ts` com PostgreSQL e bloqueio de linha ou SQLite e `BEGIN IMMEDIATE`. Respeitar a ordem de bloqueio social se necessária. Gravar estado, revisão incrementada e ledger no mesmo commit. Falha ou atualização de zero linhas cancela a transação inteira. Nenhum efeito externo. Reprocessar em homologação e exigir zero créditos extras.
6. Conferir conservação por dono, distribuição de slots, favoritos, forja, gemas, saldos, pilhas e inventário cheio, juntamente com login, reconexão, trocas, venda, recompensas repetidas, cooperação e leitura pelo cliente anterior. Só depois decidir sobre liberação.

## Interrupção e retorno

Nesta entrega basta descartar a branch de revisão ou reverter os commits de documentação e testes. Não há DDL a desfazer. Em uma eventual execução futura, desligar entradas novas, suspender escritas e reconciliar o ledger. Antes de commit, rollback transacional. Depois, se hash e revisão ainda corresponderem ao pós-estado, aplicar operação inversa idempotente em nova revisão e registrar a reversão ligada à original. Havendo uso, venda ou progresso posterior, preservar o save atual, isolar o caso e reconciliar com a cópia em ambiente separado. Em falha sistêmica, restaurar em instância paralela, conferir integridade e reaplicar eventos válidos posteriores antes de qualquer troca autorizada. Jamais substituir progresso recente por restauração cega.
