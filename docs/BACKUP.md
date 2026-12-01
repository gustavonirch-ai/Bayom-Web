# Estratégia de Backup e Recuperação (`data/bayom.db`)

O banco principal do Bayom utiliza SQLite em modo WAL (`data/bayom.db`, acompanhado de `bayom.db-wal` e `bayom.db-shm`).

## Backup seguro em execução (Hot Backup)

Não copie apenas `bayom.db` com `cp` enquanto o servidor estiver gravando sem consolidar o WAL. Utilize a API de backup do SQLite ou comando `sqlite3`:

```bash
mkdir -p backups
sqlite3 data/bayom.db ".backup 'backups/bayom-$(date +%F-%H%M).db'"
```

## Restauração

1. Interrompa o processo do servidor Bayom (`Ctrl+C` ou parada do serviço).
2. Remova ou mova os arquivos antigos (`data/bayom.db`, `data/bayom.db-wal`, `data/bayom.db-shm`).
3. Copie o arquivo de backup para `data/bayom.db`.
4. Reinicie o servidor com `npm run start`.
