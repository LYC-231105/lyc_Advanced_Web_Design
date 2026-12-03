-- ============================================================
-- 养老小程序 · Supabase 建表脚本
-- 主题：老人档案 / 服务项目 / 预约订单（三表关联）
-- 执行方式：① 让 AI 通过 Supabase MCP 执行；② 或粘贴到 Supabase SQL Editor
-- 说明：脚本可重复执行（开头会先删表）
-- ============================================================

drop table if exists public.orders cascade;
drop table if exists public.services cascade;
drop table if exists public.elders cascade;

-- ------------------------------------------------------------
-- 1. 老人档案 elders
-- ------------------------------------------------------------
create table public.elders (
  id              bigint generated always as identity primary key,
  name            text not null,
  age             int  not null check (age between 50 and 120),
  gender          text not null check (gender in ('男', '女')),
  phone           text not null,
  address         text not null,
  care_level      text not null check (care_level in ('自理', '半自理', '失能')),
  family_contact  text not null,
  created_at      timestamptz not null default now()
);

comment on table  public.elders is '老人档案表';
comment on column public.elders.care_level is '护理等级：自理 / 半自理 / 失能';
comment on column public.elders.family_contact is '家属联系人及电话';

-- ------------------------------------------------------------
-- 2. 服务项目 services
-- ------------------------------------------------------------
create table public.services (
  id            bigint generated always as identity primary key,
  name          text not null,
  category      text not null,
  description   text not null,
  price         numeric(10, 2) not null check (price >= 0),
  duration_min  int  not null check (duration_min > 0),
  provider      text not null,
  available     boolean not null default true,
  created_at    timestamptz not null default now()
);

comment on table  public.services is '养老服务项目表';
comment on column public.services.price is '单次价格（元），0 表示公益免费';
comment on column public.services.duration_min is '单次服务时长（分钟）';

-- ------------------------------------------------------------
-- 3. 预约订单 orders
-- ------------------------------------------------------------
create table public.orders (
  id            bigint generated always as identity primary key,
  elder_id      bigint not null references public.elders (id) on delete cascade,
  service_id    bigint not null references public.services (id) on delete restrict,
  scheduled_at  timestamptz not null,
  status        text not null default '待接单'
                check (status in ('待接单', '已接单', '服务中', '已完成', '已取消')),
  remark        text,
  created_at    timestamptz not null default now()
);

comment on table  public.orders is '服务预约订单表';
comment on column public.orders.scheduled_at is '预约上门时间';

create index idx_orders_elder_id   on public.orders (elder_id);
create index idx_orders_service_id on public.orders (service_id);

-- ------------------------------------------------------------
-- 4. 模拟数据（每表 8 条）
-- ------------------------------------------------------------
insert into public.elders (name, age, gender, phone, address, care_level, family_contact) values
  ('王秀兰', 78, '女', '13800000001', '北京市朝阳区望京街道花家地西里3号楼2单元501', '半自理', '女儿 王丽 13900000001'),
  ('李国强', 72, '男', '13800000002', '北京市海淀区知春里小区5号楼1单元302',       '自理',   '儿子 李明 13900000002'),
  ('张桂芳', 85, '女', '13800000003', '北京市西城区月坛街道三里河一区7号楼403',      '失能',   '女儿 张敏 13900000003'),
  ('陈建民', 68, '男', '13800000004', '北京市丰台区方庄芳城园二区9号楼1201',         '自理',   '儿子 陈亮 13900000004'),
  ('刘凤英', 81, '女', '13800000005', '北京市东城区和平里街道和平里北街12号院',      '半自理', '女儿 刘洋 13900000005'),
  ('赵德海', 76, '男', '13800000006', '北京市石景山区鲁谷街道永乐西小区4号楼602',     '失能',   '儿子 赵磊 13900000006'),
  ('孙玉梅', 70, '女', '13800000007', '北京市通州区梨园镇云景里小区10号楼801',        '自理',   '女儿 孙倩 13900000007'),
  ('周文斌', 88, '男', '13800000008', '北京市昌平区回龙观龙泽苑东区6号楼1102',        '半自理', '儿子 周洋 13900000008');

insert into public.services (name, category, description, price, duration_min, provider, available) values
  ('居家保洁',       '家政服务', '全屋日常清洁，厨房卫生间重点除垢消毒',           120.00, 120, '康乐家政',   true),
  ('上门助浴',       '生活照料', '专业人员携带助浴设备上门，协助老人安全洗浴',       200.00,  60, '康乐家政',   true),
  ('陪诊就医',       '医疗陪护', '全程陪同挂号、检查、取药，并同步告知家属',         180.00, 240, '安心陪诊',   true),
  ('营养午餐配送',   '助餐服务', '低盐低糖老年营养餐，每日午间准时送达',              25.00,  30, '幸福食堂',   true),
  ('康复训练',       '康复护理', '术后及慢病康复训练，康复师一对一指导',             150.00,  45, '仁和康复',   true),
  ('适老化改造安装', '居家改造', '跌倒报警器、紧急呼叫按钮等设备上门安装调试',       300.00,  90, '安居科技',   true),
  ('心理慰藉陪聊',   '精神关怀', '志愿者上门陪伴聊天、读书读报，缓解孤独感',           0.00,  60, '暖阳志愿队', true),
  ('夜间巡护',       '安全守护', '夜间定时上门查看，异常情况即时通知家属',            80.00,  30, '安居科技',   true);

insert into public.orders (elder_id, service_id, scheduled_at, status, remark) values
  (1, 1, '2026-12-01 09:00:00+08', '已完成', '重点清理厨房油污'),
  (2, 4, '2026-12-01 11:30:00+08', '已完成', '糖尿病餐，少油少糖'),
  (3, 2, '2026-12-02 10:00:00+08', '已接单', '需两人协助，注意防滑'),
  (4, 8, '2026-12-02 22:00:00+08', '服务中', '夜间查看门窗与燃气'),
  (5, 3, '2026-12-03 08:00:00+08', '待接单', '需陪同到市第一医院复查'),
  (6, 5, '2026-12-03 15:00:00+08', '待接单', '脑梗后右侧肢体康复训练'),
  (7, 7, '2026-12-04 14:00:00+08', '已接单', '子女在外地，希望多陪聊一会儿'),
  (8, 6, '2026-12-05 10:00:00+08', '待接单', '卧室与卫生间各装一个呼叫按钮');

-- ------------------------------------------------------------
-- 5. 权限：开启 RLS + 匿名只读策略（写入仅 service_role）
--    说明：service_role 默认绕过 RLS，因此不为其建策略即可实现"只允许 service_role 写入"
-- ------------------------------------------------------------
alter table public.elders   enable row level security;
alter table public.services enable row level security;
alter table public.orders   enable row level security;

create policy "anon_read_elders"   on public.elders   for select to anon, authenticated using (true);
create policy "anon_read_services" on public.services for select to anon, authenticated using (true);
create policy "anon_read_orders"   on public.orders   for select to anon, authenticated using (true);

-- 数据 API 访问授权
grant usage on schema public to anon, authenticated;
grant select on public.elders, public.services, public.orders to anon, authenticated;
grant all    on public.elders, public.services, public.orders to service_role;

-- ------------------------------------------------------------
-- 6. 验收用：各表行数（应为 8 / 8 / 8）
-- ------------------------------------------------------------
select 'elders' as table_name, count(*) as rows from public.elders
union all
select 'services', count(*) from public.services
union all
select 'orders',   count(*) from public.orders;
