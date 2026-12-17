# Contratos de dados · Expansão 03 · v1

[Auditoria](AUDITORIA.md) · [Simulação](MIGRACAO.md) · [Status](STATUS.md)

**Especificação para revisão, sem ativação.** Estes nomes descrevem contratos lógicos. Não criam tabelas, rotas, saldos, recompensas ou regras novas no jogo. Prefixo de versão proposto `tribo.exp03/<tipo>/v1`. Ler primeiro o modelo atual. JSON legado sem esse prefixo continua válido. Uma versão incompatível deve recusar mutação e preservar o original. Evoluções aditivas mantêm campos desconhecidos, identificadores e semântica. Nunca reutilizar um ID removido.

## Convenções

- O servidor determina `owner` a partir da sessão e carrega `characters.state`. Não aceitar saldo, bônus, raridade, resultado ou dono enviados pelo cliente. Enquanto houver uma linha por conta, `owner` é a chave do personagem. Não usar nome, e-mail ou gênero como chave. Ambiente e identidade do provedor delimitam cada espaço de IDs.
- `id` é string opaca estável, `version` é a versão imutável da definição publicada, `revision` é o inteiro de concorrência de `characters`. Horas de jogo em milissegundos UTC do servidor, quantidades inteiras positivas e saldos inteiros não negativos, todos dentro da faixa exata. Valores percentuais têm unidade declarada. Limites e arredondamento seguem o domínio original.
- Comando futuro com efeito econômico leva `operationId`, tipo, revisão esperada e referências aos objetos. Persistir resultado único por ambiente, dono, operação e hash da intenção. Repetir pedido idêntico devolve o resultado. Mesma chave com intenção divergente gera conflito. A revisão sozinha não substitui idempotência durável.

## Catálogo e personagem

| Tipo v1 | Dados e vínculo atual | Invariantes |
|---|---|---|
| `item-template` | `definition, version, kind, name, description, slot, level, class?, twoHanded?, rarityId, stat?, bonus, modifiers?, price, assetId, sourceIds, enabled`. Adaptar `shared/catalog.ts`, `shared/shop.ts` e geradores legados. | Modelo compartilhado e versionado. Preço de venda separado do custo de compra. Não recalcular itens antigos usando uma ficha nova. Artefato futuro universal tem nível mínimo e não altera o corpo. |
| `item-instance` | `owner, id, definition, templateVersion?, location, snapshot, acquiredAt?, origin, grantId?`. Snapshot inclui campos reais de `Item` com forja, gema, raridade e valor. | ID único por dono, inclusive recuperação. Equipado permanece em `items` com vínculo em `equipped`. Recuperação é alternativa exclusiva à posse ativa. Favorito usa `equipment:<id>`. Datas desconhecidas não são fabricadas. |
| `stack` | `owner, stackId, quantity, stackDate?, location`. Usar `shared/inventory.ts:stacks`, `stackQuantity` e `server/inventory.ts`. | Preservar a disposição atual das pilhas. Crédito e débito indivisíveis, sem negativos, expiração ou perda por capacidade. Não converter consumíveis e materiais em equipamento. |
| `slot` | `slotId, family, accepts, limit, conflicts, order, enabled`. Conservar chaves em português de `shared/equipment.ts`. | Validar classe, nível, mãos, anéis, combate, capacidade e posse. Oito nomes reservados apenas no design: pedra, colar, anel, runa, orbe, tesseracto, talismã, tiara. Resolver anéis, amuleto e ornamentos antes de qualquer tradução. Nenhum slot adicional autorizado. |
| `attribute` | `key, legacyIndex, unit, operation, amount, appliesTo, cap?, sourceId`. Ordem dos índices 0–10 na [auditoria](AUDITORIA.md). | Usar `itemStats`, `equipmentStats`, `stats` e `playerCombat`. Contar cada instância uma vez. Não mudar a fonte do dano do arqueiro. Utilidade limitada pode gerar aviso futuro, sem proibir equipamento universal elegível. |
| `rarity` | `rarityId, label, rank, color, border, badgeAssetId, legacyName?`. Fonte atual em `shared/rarity.ts`. | Mapear pelo nome estável, não por índice. Preservar os cinco existentes. Muito raro, mítico e divino são previstos, sem chances ou cores novas nesta etapa. Premium é canal de venda. |

## Aparência e distribuição

| Tipo v1 | Campos mínimos propostos | Limites de validação |
|---|---|---|
| `skin` | `skinId, version, collectionId, variantId, rarityId, bonuses, assetSetId, enabled` e vínculo `owner, equippedSkinId?, entitlementId`. | Uma roupa completa equipada, compatível com classe e gênero. Posse sem equipar não soma bônus. O §24 original limita vantagens cosméticas. O design novo admite bônus apenas da equipada. Registrar decisão de balanceamento e acesso jogando antes de liberar. Arma funcional preservada. |
| `collection` / `variant` | `collectionId, variantIds, grantScope` e `variantId, collectionId, class, female, assetSetId`. | Matriz guerreiro, arqueiro e mago × dois valores de `female`. Posse por variante ou conjunto explicitada na oferta, sem concessão implícita das demais. |
| `asset-registry` | `assetId, version, hash, status, variant, scene, state, direction, frame, durationMs, atlas, rect, pivot, anchor, scale, depth, mask?, weaponSocket?, fallback`. | Validar retrato, mapa, repouso, corrida, combate, ataque, habilidade, defesa, dano, Fúria, vitória, derrota, presença, redução de movimento e espelhamento. Sem alterar colisão. Se faltar cobertura, usar a arte original inteira. Conceito não é sprite aprovado. |
| `recipe` | `recipeId, version, inputs[{definition/instanceId,quantity}], requirements, costs[{currency,amount}], output, enabled`. | Resolver quantidades e custos no servidor, conferir duplicidade, posse, favoritos, peças em uso e capacidade. Receita garantida quando autorizada. Débitos e entrega na mesma transação. Não conflitar com `forge` ou preparo de consumíveis. |
| `drop` | `tableId, version, encounterId, eligibility, groups[{rolls,weightNone,entries}], grantKey`. Cada entrada tem ID, peso, quantidade e requisitos. | Filtrar por inimigo, contexto, classe e nível. Normalizar dentro do grupo incluindo nenhum prêmio. Soma zero não concede nada. Rolagens independentes separadas. Sorteio do servidor, chave da vitória + beneficiário + grupo + índice. Usar a recuperação. Preservar fontes legadas até mudança aprovada. |

## Economia e auditoria

| Tipo v1 | Campos mínimos propostos | Limites de validação |
|---|---|---|
| `wallet` / `ledger` | `owner, currency, balance, revision` e `entryId, operationId, delta, before, after, reason, referenceId, at`. | O ouro continua em `Player.gold`, sem saldo paralelo. A Moeda Rúnica exige decisão de escopo e razão de movimentação. Materiais de cristal não são dinheiro. BRL só em centavos no pedido, fora da carteira. Reversão por lançamento compensatório. |
| `order` | `orderId, owner, offerId, catalogVersion, provider, environment, providerPaymentId?, amountMinor, currency, status, operationId`. | Validar no servidor oferta determinística, beneficiário, valor, ambiente e confirmação do provedor. Estados propostos pendente, confirmado, recusado, cancelado, estornado. Um pagamento por provedor e ambiente. Não conceder por retorno do navegador. Não vender sorteios por dinheiro. Nenhuma integração ativada. |
| `entitlement` | `grantId, owner, sourceType, sourceId, lineId, targetId, quantity, scope, state, grantedAt?, reversalOf?`. | Unicidade por origem autorizada, ambiente, dono e linha. Conceder e registrar uma só vez mesmo offline. Reconciliar repetição, reembolso e entrega pendente. Não perder concessão se o jogador sair. |
| `flags` | `featureId, environment, version, enabled, audience, updatedAt, actor`. | Somente configuração confiável do servidor. Ausente ou desconhecida significa desativada. Cliente esconde entrada indisponível, servidor rejeita a ação. Desligar separadamente aquisição, uso, migração e cobrança. Não apagar dados ao desligar. |
| `audit-log` / `migration-ledger` | `eventId, environment, actor, ownerRef, operationId, migrationId?, instanceId?, ruleHash, revisionBefore, revisionAfter, outcome, reason, at`. | Eventos anexados, acesso restrito e retenção definida antes da operação. Guardar pré-imagem cifrada separada para reversão. Não registrar senha, token, dados de pagamento ou save integral nos logs operacionais. Chave e repetição em [Migração](MIGRACAO.md). |

## Isolamento e testes antes de ativar

Nenhuma flag nova foi instalada. As existentes continuam independentes: `TRIBO_MULTIPLAYER=1` local ou modo online, `TRIBO_TURN_MS`, `TRIBO_RECONNECT_MS`, `TRIBO_FREIXO_FESTIVAL_START`, `TRIBO_WINDOWS`, `TRIBO_WINDOWS_BUILD` e inspetor de desenvolvimento `?paper-doll=1`. Não reutilizá-las como autorização comercial.

Para cada futura revisão autorizada, partir da base revisada, conferir o [registro](STATUS.md), usar banco e identidade isolados e comparar com a linha de base. Testar com os novos recursos desligados, com payload inválido, dono incorreto, concorrência, falha entre débito e crédito, repetição, queda, reinício, mochila cheia e rollback. Repetir em SQLite e PostgreSQL de homologação. Desligar novas entradas primeiro, impedir novas escritas e drenar operações já confirmadas em fila de reconciliação. Manter leitura dos itens antigos e do histórico. Nenhuma cobrança real nos testes.
