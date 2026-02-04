-- Create teams table for tournament management
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number TEXT,
  team_name TEXT NOT NULL,
  leader_uid TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  group_name TEXT NOT NULL,
  status TEXT DEFAULT 'approved',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster searches
CREATE INDEX IF NOT EXISTS idx_teams_leader_uid ON public.teams(leader_uid);
CREATE INDEX IF NOT EXISTS idx_teams_whatsapp ON public.teams(whatsapp);
CREATE INDEX IF NOT EXISTS idx_teams_group ON public.teams(group_name);

-- Enable Row Level Security
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read teams (for player search)
CREATE POLICY "Anyone can view teams" ON public.teams
  FOR SELECT USING (true);

-- Allow anyone to insert teams (for admin upload - we handle auth in app)
CREATE POLICY "Anyone can insert teams" ON public.teams
  FOR INSERT WITH CHECK (true);

-- Allow anyone to delete teams (for admin clear - we handle auth in app)
CREATE POLICY "Anyone can delete teams" ON public.teams
  FOR DELETE USING (true);
