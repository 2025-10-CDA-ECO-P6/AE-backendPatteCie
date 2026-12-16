-- Migration des rôles : anciens rôles "OWNER" et "user" -> "client"
-- Idempotente : ne modifie que les lignes qui ont encore un ancien rôle.
-- Rôles valides : client, veterinaire, assistant

UPDATE "User"
SET role = 'client'
WHERE role IN ('OWNER', 'user');
