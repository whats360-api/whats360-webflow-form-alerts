export function d1Store(db) {
  return {
    async issueState(digest, expiresAt) {
      await db.batch([
        db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').bind(expiresAt-600_000),
        db.prepare('INSERT INTO oauth_states(digest,expires_at) VALUES(?,?)').bind(digest,expiresAt),
      ]);
    },
    async consumeState(digest, now) {
      const result = await db.prepare('DELETE FROM oauth_states WHERE digest=? AND expires_at>?').bind(digest,now).run();
      return result.meta.changes===1;
    },
    async saveInstallation({id,sealedToken,siteIds,workspaceIds,scopes,at}) {
      await db.prepare(`INSERT INTO installations(id,sealed_token,site_ids,workspace_ids,scopes,modified_at) VALUES(?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET sealed_token=excluded.sealed_token, site_ids=excluded.site_ids,
        workspace_ids=excluded.workspace_ids, scopes=excluded.scopes, modified_at=excluded.modified_at`)
        .bind(id,sealedToken,JSON.stringify(siteIds),JSON.stringify(workspaceIds),JSON.stringify(scopes),at).run();
    },
    getInstallation(id) {
      return db.prepare('SELECT sealed_token AS sealedToken FROM installations WHERE id=?').bind(id).first();
    },
    async deleteInstallation(id, sealedToken) {
      return (await db.prepare('DELETE FROM installations WHERE id=? AND sealed_token=?').bind(id,sealedToken).run()).meta.changes===1;
    },
  };
}
