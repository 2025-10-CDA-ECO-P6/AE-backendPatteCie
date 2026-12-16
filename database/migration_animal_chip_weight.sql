-- Migration : numéro de puce en texte unique, poids décimal
-- À exécuter une fois sur une base existante (les données sont conservées).

ALTER TABLE "Animal"
    ALTER COLUMN weight_kg TYPE DOUBLE PRECISION USING weight_kg::double precision;

ALTER TABLE "Animal"
    ALTER COLUMN chip_number TYPE VARCHAR(20) USING chip_number::varchar;

ALTER TABLE "Animal"
    ADD CONSTRAINT "Animal_chip_number_key" UNIQUE (chip_number);
