-- Preserve real capacities such as the CBS Lima's 6.5 kg without rounding.
ALTER TABLE "setups"
ALTER COLUMN "max_load_kg" TYPE DECIMAL(12, 2)
USING "max_load_kg"::DECIMAL(12, 2);
