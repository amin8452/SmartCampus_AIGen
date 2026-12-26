\pset pager off
-- Diagnostic read-only: published, latest, fully indexed sources only.
SELECT CASE WHEN d.type='SMARTCAMPUS_CATALOGUE_AUTO_V1' THEN 'CATALOGUE_POSTGRESQL' ELSE 'DOCUMENT_SITE' END AS origine,
       COUNT(DISTINCT d.id) AS sources, COUNT(dc.id) AS fragments, COUNT(dc.embedding) AS vecteurs
FROM documents d
JOIN document_versions dv ON dv."documentId"=d.id
JOIN document_chunks dc ON dc."documentVersionId"=dv.id
LEFT JOIN formations f ON f.id=d."formationId"
JOIN LATERAL (SELECT t.statut,t."typeOperation" FROM traitements_documents t WHERE t."documentVersionId"=dv.id ORDER BY t."createdAt" DESC,t.id DESC LIMIT 1) t ON t.statut='TERMINE' AND t."typeOperation"<>'SUPPRESSION'
WHERE d.statut='ACTIF' AND d."statutPublication"='PUBLIE' AND (d."formationId" IS NULL OR f.statut='PUBLIE')
  AND NOT EXISTS (SELECT 1 FROM document_versions newer WHERE newer."documentId"=d.id AND newer.version>dv.version)
GROUP BY 1 ORDER BY 1;
-- Current catalogue facts: no mutation.
SELECT f.id,e.code,f.nom,f.description FROM formations f JOIN etablissements e ON e.id=f."etablissementId" WHERE f.nom ILIKE '%civil%' AND f.statut='PUBLIE';
-- Latest upload and index status, excluding synthetic catalogue snapshots.
SELECT d.id,d.nom,d.statut,d."statutPublication",dv.version,t.statut AS traitement,COUNT(dc.id) AS fragments,COUNT(dc.embedding) AS vecteurs
FROM documents d
JOIN LATERAL (SELECT * FROM document_versions v WHERE v."documentId"=d.id ORDER BY v.version DESC LIMIT 1) dv ON true
LEFT JOIN LATERAL (SELECT x.statut FROM traitements_documents x WHERE x."documentVersionId"=dv.id ORDER BY x."createdAt" DESC,x.id DESC LIMIT 1) t ON true
LEFT JOIN document_chunks dc ON dc."documentVersionId"=dv.id
WHERE d.type<>'SMARTCAMPUS_CATALOGUE_AUTO_V1'
GROUP BY d.id,d.nom,d.statut,d."statutPublication",dv.version,t.statut ORDER BY d.id DESC;

-- Dernier traitement par document (erreur et vecteurs toutes versions).
SELECT d.id,d.nom,d.statut,d."statutPublication",t.statut AS traitement,t.erreur,
       (SELECT count(*) FROM document_chunks c JOIN document_versions v ON v.id=c."documentVersionId" WHERE v."documentId"=d.id) AS fragments_total,
       (SELECT count(c.embedding) FROM document_chunks c JOIN document_versions v ON v.id=c."documentVersionId" WHERE v."documentId"=d.id) AS vecteurs_total
FROM documents d
LEFT JOIN LATERAL (SELECT t.statut,t.erreur FROM traitements_documents t JOIN document_versions v ON v.id=t."documentVersionId" WHERE v."documentId"=d.id ORDER BY v.version DESC,t."createdAt" DESC,t.id DESC LIMIT 1) t ON true
WHERE d.type<>'SMARTCAMPUS_CATALOGUE_AUTO_V1' ORDER BY d.id DESC;
