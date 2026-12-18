-- 1. Products table
create table if not exists products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  category text not null default 'General',
  price numeric(10, 2) not null,
  image_url text,
  description text,
  stock int not null default 10,
  created_at timestamptz default now()
);

-- 2. Orders table
create table if not exists orders (
  id uuid default gen_random_uuid() primary key,
  customer_name text not null,
  phone text not null,
  address text not null,
  payment_method text not null default 'Cash on Delivery',
  items jsonb not null,
  total numeric(10, 2) not null,
  status text not null default 'pending',
  created_at timestamptz default now()
);

-- 3. Enable Row Level Security (RLS)
alter table products enable row level security;
alter table orders enable row level security;

-- Allow anyone to VIEW products
create policy "Public can read products"
  on products for select
  using (true);

-- Allow anyone to CREATE an order (but NOT read other people's orders)
create policy "Public can insert orders"
  on orders for insert
  with check (true);

-- 4. Seed sample products
insert into products (name, category, price, image_url, description, stock) values
  ('Minimalist Watch', 'Accessories', 45.00, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80', 'Clean everyday wristwatch with leather strap.', 12),
  ('Wireless Headphones', 'Electronics', 65.00, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80', 'Comfortable over-ear headphones with rich sound.', 8),
  ('Canvas Backpack', 'Bags', 38.00, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80', 'Durable daily backpack that fits a 15-inch laptop.', 15),
  ('Ceramic Coffee Mug', 'Home', 14.00, 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80', 'Matte ceramic mug, dishwasher safe.', 25),
  ('Desk Lamp', 'Home', 29.00, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80', 'Warm LED desk lamp with adjustable neck.', 10),
  ('Sunglasses', 'Accessories', 22.00, 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&q=80', 'UV400 classic sunglasses.', 20);