-- สคริปต์สร้างตารางสำหรับระบบติดตามการดำเนินงาน (Progress Tracker) บน Supabase
-- วิธีใช้: คัดลอกโค้ดนี้ไปวางใน Supabase Dashboard > SQL Editor แล้วกด Run

-- 1. ตารางหลักเก็บรายการงาน
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,                          -- ชื่องาน
    description TEXT DEFAULT '',                  -- รายละเอียดเพิ่มเติม
    assignee TEXT DEFAULT '',                     -- ผู้รับผิดชอบ
    category TEXT DEFAULT 'ทั่วไป',               -- หมวดหมู่
    progress INTEGER NOT NULL DEFAULT 0           -- ความคืบหน้า: 0, 25, 50, 75, 100
        CHECK (progress IN (0, 25, 50, 75, 100)),
    due_date DATE,                                -- กำหนดส่ง (ถ้ามี)
    extra_notes JSONB DEFAULT '[]'::jsonb,        -- ข้อมูลเพิ่มเติม / บันทึกอัปเดตย่อย
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. อัปเดต updated_at อัตโนมัติเมื่อมีการแก้ไขข้อมูล
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_tasks_updated_at ON public.tasks;
CREATE TRIGGER set_tasks_updated_at
    BEFORE UPDATE ON public.tasks
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 3. เปิดใช้งาน Row Level Security (RLS)
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- นโยบายสำหรับใช้งานภายในทีม (อ่าน/เพิ่ม/แก้ไข/ลบได้ผ่าน Anon Key)
-- หมายเหตุ: หากต้องการระบบล็อกอินในอนาคต สามารถเปลี่ยน TO anon เป็น TO authenticated ได้
CREATE POLICY "Allow public read access" ON public.tasks
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Allow public insert access" ON public.tasks
    FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Allow public update access" ON public.tasks
    FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public delete access" ON public.tasks
    FOR DELETE TO anon, authenticated USING (true);

-- 4. ตารางเก็บการตั้งค่าหลังบ้าน (หัวข้อ, โลโก้, ฟอนต์, สีธีม, สิทธิ์)
CREATE TABLE IF NOT EXISTS public.app_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    site_title TEXT DEFAULT 'ระบบติดตามการดำเนินงาน',
    site_subtitle TEXT DEFAULT 'Progress Tracker & Milestone Dashboard',
    logo_url TEXT DEFAULT '',
    font_size INTEGER DEFAULT 16,
    theme_color TEXT DEFAULT '#2563eb',
    allow_user_tick BOOLEAN DEFAULT FALSE,
    admin_pin TEXT DEFAULT '1234',
    staff_users JSONB DEFAULT '[]'::jsonb,
    homecoming_stats JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read settings" ON public.app_settings
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Allow public upsert settings" ON public.app_settings
    FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
