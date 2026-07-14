function MitreMapping({ techniques }) {
  return (
    <section className="card" aria-label="MITRE ATT&CK Eşleştirmesi">
      <div className="card__header">
        <h2>MITRE ATT&amp;CK Eşleştirmesi (MITRE ATT&amp;CK Mapping)</h2>
      </div>

      {!techniques || techniques.length === 0 ? (
        <p className="empty-hint">Eşleşen bir MITRE ATT&amp;CK tekniği bulunamadı.</p>
      ) : (
        <ul className="mitre-list">
          {techniques.map((t) => (
            <li className={`mitre-item ${t.verified ? '' : 'mitre-item--unverified'}`} key={t.id}>
              <div className="mitre-item__header">
                <span className="mitre-item__id">{t.id}</span>
                <span className="mitre-item__name">{t.name}</span>
                {!t.verified && (
                  <span className="badge badge--warning">Doğrulanmamış (Unverified) — AI önerisi, yerel katalogda yok</span>
                )}
              </div>
              <p className="mitre-item__description">{t.description}</p>
              <p className="mitre-item__reason">
                <strong>Neden ilişkilendirildi: </strong>
                {t.reason}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default MitreMapping;
