# Arquitetura

Cliente Phaser 3 e Vite em TypeScript. O cliente envia destinos e ações por HTTP. O servidor Node valida ações e persiste o estado. O conteúdo TypeScript é compartilhado. O protótipo usa SQLite e autenticação local de desenvolvimento por padrão. Supabase Auth e PostgreSQL podem ser habilitados em conjunto. Toda mutação do personagem usa revisão otimista, incluindo a concessão de recompensas e a remoção do encontro em uma única gravação.

O mapa usa uma grade com obstáculos e busca em largura. A posição é validada pelo servidor. Colyseus e Capacitor são previstos para sincronização entre jogadores e distribuição Android.

Missão, materiais e avanço na cripta ficam no mesmo estado versionado do personagem. O servidor aplica recompensas e progresso na mesma mutação que encerra o turno. A presença online se restringe à instância ativa do servidor e usa dados de personagens autenticados. Ela expira após 15 segundos sem atualização.
