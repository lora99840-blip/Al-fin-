
-- 1. Tabla de Perfiles de Usuario
CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    email_or_phone TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'USER',
    balance NUMERIC DEFAULT 0,
    commission_balance NUMERIC DEFAULT 0,
    vip_levels JSONB DEFAULT '[]',
    upline_id TEXT,
    is_blocked BOOLEAN DEFAULT FALSE,
    has_welcome_bonus BOOLEAN DEFAULT TRUE,
    registered_at BIGINT
);

-- 2. Tabla de Recargas
CREATE TABLE IF NOT EXISTS recharges (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES profiles(id),
    amount NUMERIC NOT NULL,
    method TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING',
    proof_image TEXT,
    created_at BIGINT,
    account_details TEXT
);

-- 3. Tabla de Retiros
CREATE TABLE IF NOT EXISTS withdrawals (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES profiles(id),
    amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'PENDING',
    destination TEXT NOT NULL,
    created_at BIGINT
);

-- 4. Tabla de Códigos Promocionales
CREATE TABLE IF NOT EXISTS promo_codes (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    total_amount NUMERIC NOT NULL,
    uses_remaining INTEGER NOT NULL,
    total_uses INTEGER NOT NULL,
    claimed_by_ids JSONB DEFAULT '[]'
);

-- 5. Tabla de Transacciones (Historial)
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES profiles(id),
    amount NUMERIC NOT NULL,
    type TEXT NOT NULL,
    description TEXT,
    created_at BIGINT
);

-- 6. Insertar Usuario Administrador Inicial
-- Nota: La contraseña es 'deo 14a' como definiste en constants.ts
INSERT INTO profiles (
    id, 
    username, 
    email_or_phone, 
    password, 
    role, 
    balance, 
    commission_balance, 
    vip_levels, 
    is_blocked, 
    has_welcome_bonus, 
    registered_at
) VALUES (
    'admin-id', 
    'Admin Principal', 
    'admin', 
    'deo 14a', 
    'ADMIN', 
    0, 
    0, 
    '[]', 
    FALSE, 
    FALSE, 
    extract(epoch from now())::bigint * 1000
) ON CONFLICT (id) DO NOTHING;

-- Habilitar acceso público (Solo para propósitos de MVP/Prototipo rápido)
-- En producción deberías configurar RLS (Row Level Security) adecuadamente.
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE recharges DISABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawals DISABLE ROW LEVEL SECURITY;
ALTER TABLE promo_codes DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
