"use client"

import { useState, useEffect } from "react"
import { Search, Upload, Users, Shield, CheckCircle, XCircle, Smartphone, Hash, Lock, LogOut, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface Team {
  id?: string
  registration_number: string
  team_name: string
  leader_uid: string
  whatsapp: string
  group_name: string
  status: string
}

const whatsAppLinks: Record<string, string> = {
  A: "https://chat.whatsapp.com/DWvbnMHxSDvIBuqYORtAD1",
  B: "https://chat.whatsapp.com/BQBVY8uhKGkDBf9o9zlRtL",
  C: "https://chat.whatsapp.com/HLYGU0m9XJTDNoSzdUzgYy",
  D: "https://chat.whatsapp.com/BB2k2oSLFIBKOQmrEq9kxf",
  E: "https://chat.whatsapp.com/GYlprY07zLd8I3R4tTZLY8",
  F: "https://chat.whatsapp.com/LGUEvZ8j2gE9sj3jh97z8m",
  G: "https://chat.whatsapp.com/CNz6gbzAwPyHN1e4oHNLcN",
  H: "https://chat.whatsapp.com/EquQyHlCgYxKomRVdJrQ7K",
  I: "https://chat.whatsapp.com/Dl0ZnlH3BKu57R5tB73bxu",
  J: "https://chat.whatsapp.com/JHnpk0QNnW39fpuvt81lVa",
}

const groups = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]

const ADMIN_CREDENTIALS = {
  username: "ATX",
  password: "123321",
}

export default function TournamentPage() {
  const [activeTab, setActiveTab] = useState<"player" | "admin">("player")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResult, setSearchResult] = useState<Team | null>(null)
  const [searchPerformed, setSearchPerformed] = useState(false)
  const [teams, setTeams] = useState<Team[]>([])
  const [rawData, setRawData] = useState("")
  const [selectedGroup, setSelectedGroup] = useState("A")
  const [uploadMessage, setUploadMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  
  // Admin auth state
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false)
  const [adminUsername, setAdminUsername] = useState("")
  const [adminPassword, setAdminPassword] = useState("")
  const [loginError, setLoginError] = useState("")

  const supabase = createClient()

  // Fetch teams from Supabase on mount
  useEffect(() => {
    fetchTeams()
    // Check if admin is already logged in
    const adminSession = localStorage.getItem("adminLoggedIn")
    if (adminSession === "true") {
      setIsAdminLoggedIn(true)
    }
  }, [])

  const fetchTeams = async () => {
    setIsLoading(true)
    const { data, error } = await supabase
      .from("teams")
      .select("*")
      .order("created_at", { ascending: false })
    
    if (error) {
      console.error("Error fetching teams:", error)
    } else {
      setTeams(data || [])
    }
    setIsLoading(false)
  }

  const handleAdminLogin = () => {
    if (adminUsername === ADMIN_CREDENTIALS.username && adminPassword === ADMIN_CREDENTIALS.password) {
      setIsAdminLoggedIn(true)
      setLoginError("")
      localStorage.setItem("adminLoggedIn", "true")
    } else {
      setLoginError("Invalid username or password")
    }
  }

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false)
    setAdminUsername("")
    setAdminPassword("")
    localStorage.removeItem("adminLoggedIn")
    setActiveTab("player")
  }

  const parseTeamData = (text: string): Omit<Team, "group_name" | "id">[] => {
    const registrations = text.split(/Registration #\d+/).filter((block) => block.trim())
    const parsed: Omit<Team, "group_name" | "id">[] = []

    const fullText = text
    const regMatches = fullText.match(/Registration #(\d+)/g) || []
    const regNumbers = regMatches.map((m) => m.replace("Registration #", ""))

    registrations.forEach((block, index) => {
      const teamNameMatch = block.match(/Team Name:\s*(.+?)(?:\n|$)/)
      const leaderUIDMatch = block.match(/Leader UID:\s*(\d+)/)
      const whatsAppMatch = block.match(/WhatsApp:\s*(\+?\d+)/)
      const statusMatch = block.match(/Status:\s*(\w+)/)

      if (teamNameMatch && leaderUIDMatch && whatsAppMatch) {
        parsed.push({
          registration_number: regNumbers[index] || String(index + 1),
          team_name: teamNameMatch[1].trim(),
          leader_uid: leaderUIDMatch[1].trim(),
          whatsapp: whatsAppMatch[1].trim(),
          status: statusMatch ? statusMatch[1].trim() : "approved",
        })
      }
    })

    return parsed
  }

  const handleSearch = () => {
    setSearchPerformed(true)
    const query = searchQuery.trim().toLowerCase()

    if (!query) {
      setSearchResult(null)
      return
    }

    const found = teams.find(
      (team) =>
        team.leader_uid.toLowerCase() === query ||
        team.whatsapp.toLowerCase().includes(query) ||
        team.whatsapp.replace(/\D/g, "").includes(query.replace(/\D/g, ""))
    )

    setSearchResult(found || null)
  }

  const handleUpload = async () => {
    if (!rawData.trim()) {
      setUploadMessage({ type: "error", text: "Please paste team data first!" })
      return
    }

    const parsedTeams = parseTeamData(rawData)

    if (parsedTeams.length === 0) {
      setUploadMessage({ type: "error", text: "Could not parse any teams from the data. Check the format." })
      return
    }

    setIsUploading(true)

    const teamsWithGroup = parsedTeams.map((team) => ({
      ...team,
      group_name: selectedGroup,
    }))

    // Filter out teams that already exist
    const existingUIDs = new Set(teams.map((t) => t.leader_uid))
    const newTeams = teamsWithGroup.filter((t) => !existingUIDs.has(t.leader_uid))

    if (newTeams.length === 0) {
      setUploadMessage({ type: "error", text: "All teams already exist in the database." })
      setIsUploading(false)
      return
    }

    const { error } = await supabase.from("teams").insert(newTeams)

    if (error) {
      console.error("Error uploading teams:", error)
      setUploadMessage({ type: "error", text: "Failed to upload teams. Please try again." })
    } else {
      setUploadMessage({
        type: "success",
        text: `Successfully added ${newTeams.length} team(s) to Group ${selectedGroup}!`,
      })
      setRawData("")
      fetchTeams() // Refresh the team list
    }

    setIsUploading(false)
    setTimeout(() => setUploadMessage(null), 3000)
  }

  const clearAllData = async () => {
    if (confirm("Are you sure you want to delete all team data?")) {
      const { error } = await supabase.from("teams").delete().neq("id", "00000000-0000-0000-0000-000000000000")
      
      if (error) {
        console.error("Error clearing teams:", error)
        setUploadMessage({ type: "error", text: "Failed to clear data. Please try again." })
      } else {
        setTeams([])
        setUploadMessage({ type: "success", text: "All data cleared!" })
      }
      setTimeout(() => setUploadMessage(null), 3000)
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-primary/30 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Shield className="w-6 h-6 text-background" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  FFAB E-SPORTS
                </h1>
                <p className="text-xs text-muted-foreground">Tournament Management</p>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex items-center gap-3">
              {isAdminLoggedIn && (
                <button
                  onClick={handleAdminLogout}
                  className="px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-all flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              )}
              <div className="flex bg-muted rounded-lg p-1">
                <button
                  onClick={() => setActiveTab("player")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                    activeTab === "player"
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Player
                </button>
                <button
                  onClick={() => setActiveTab("admin")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                    activeTab === "admin"
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {activeTab === "player" ? (
          /* Player Section */
          <div className="max-w-2xl mx-auto space-y-8">
            {/* Search Card */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-xl shadow-primary/5">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold mb-2">Find Your Team</h2>
                <p className="text-muted-foreground">
                  Enter your Leader UID or WhatsApp number to find your group assignment
                </p>
              </div>

              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    placeholder="Enter Leader UID or WhatsApp..."
                    className="w-full pl-12 pr-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  className="px-6 py-3 bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-primary/25"
                >
                  Search
                </button>
              </div>
            </div>

            {/* Search Results */}
            {searchPerformed && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                {searchResult ? (
                  <div className="bg-card border border-accent/50 rounded-2xl p-6 shadow-xl shadow-accent/10">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle className="w-6 h-6 text-accent" />
                      <h3 className="text-lg font-semibold text-accent">Team Found!</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-muted rounded-xl p-4">
                          <p className="text-xs text-muted-foreground mb-1">Team Name</p>
                          <p className="font-bold text-lg">{searchResult.team_name}</p>
                        </div>
                        <div className="bg-muted rounded-xl p-4">
                          <p className="text-xs text-muted-foreground mb-1">Assigned Group</p>
                          <p className="font-bold text-lg text-primary">Group {searchResult.group_name}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-muted rounded-xl p-4 flex items-center gap-3">
                          <Hash className="w-5 h-5 text-primary" />
                          <div>
                            <p className="text-xs text-muted-foreground">Leader UID</p>
                            <p className="font-mono text-sm">{searchResult.leader_uid}</p>
                          </div>
                        </div>
                        <div className="bg-muted rounded-xl p-4 flex items-center gap-3">
                          <Smartphone className="w-5 h-5 text-accent" />
                          <div>
                            <p className="text-xs text-muted-foreground">WhatsApp</p>
                            <p className="font-mono text-sm">{searchResult.whatsapp}</p>
                          </div>
                        </div>
                      </div>

                      <a
                        href={whatsAppLinks[searchResult.group_name]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 w-full py-4 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold rounded-xl transition-all shadow-lg"
                      >
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                        </svg>
                        Join Group {searchResult.group_name} WhatsApp
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="bg-card border border-destructive/50 rounded-2xl p-6 text-center">
                    <XCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-destructive mb-2">Team Not Found</h3>
                    <p className="text-muted-foreground">
                      No team matches your search. Please check your Leader UID or WhatsApp number.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-card border border-border rounded-xl p-4 text-center">
                {isLoading ? (
                  <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
                ) : (
                  <p className="text-3xl font-bold text-primary">{teams.length}</p>
                )}
                <p className="text-sm text-muted-foreground">Total Teams</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 text-center">
                {isLoading ? (
                  <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto" />
                ) : (
                  <p className="text-3xl font-bold text-accent">
                    {new Set(teams.map((t) => t.group_name)).size}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">Active Groups</p>
              </div>
            </div>
          </div>
        ) : !isAdminLoggedIn ? (
          /* Admin Login */
          <div className="max-w-md mx-auto">
            <div className="bg-card border border-border rounded-2xl p-8 shadow-xl shadow-primary/5">
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Lock className="w-8 h-8 text-background" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Admin Login</h2>
                <p className="text-muted-foreground text-sm">Enter your credentials to access the admin panel</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Username</label>
                  <input
                    type="text"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()}
                    placeholder="Enter username"
                    className="w-full px-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Password</label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()}
                    placeholder="Enter password"
                    className="w-full px-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-destructive/20 text-destructive border border-destructive/30 flex items-center gap-2 text-sm">
                    <XCircle className="w-4 h-4" />
                    {loginError}
                  </div>
                )}

                <button
                  onClick={handleAdminLogin}
                  className="w-full py-4 bg-gradient-to-r from-primary to-accent text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-primary/25"
                >
                  Login to Admin Panel
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Admin Section */
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Upload Card */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-xl shadow-primary/5">
              <div className="flex items-center gap-3 mb-6">
                <Upload className="w-6 h-6 text-primary" />
                <h2 className="text-xl font-bold">Upload Team Data</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Select Group</label>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="w-full px-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {groups.map((g) => (
                      <option key={g} value={g}>
                        Group {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Paste Raw Data</label>
                  <textarea
                    value={rawData}
                    onChange={(e) => setRawData(e.target.value)}
                    placeholder={`Registration #1\nTeam Name: FFAB\nLeader UID: 10065307925\nWhatsApp: +88001715464335\n...\n(Status: approved)`}
                    className="w-full h-48 px-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm resize-none"
                  />
                </div>

                {uploadMessage && (
                  <div
                    className={`p-4 rounded-xl flex items-center gap-2 ${
                      uploadMessage.type === "success"
                        ? "bg-accent/20 text-accent border border-accent/30"
                        : "bg-destructive/20 text-destructive border border-destructive/30"
                    }`}
                  >
                    {uploadMessage.type === "success" ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <XCircle className="w-5 h-5" />
                    )}
                    {uploadMessage.text}
                  </div>
                )}

                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="w-full py-4 bg-gradient-to-r from-primary to-accent text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-primary/25 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    `Upload Teams to Group ${selectedGroup}`
                  )}
                </button>
              </div>
            </div>

            {/* Team List */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-xl shadow-primary/5">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Users className="w-6 h-6 text-accent" />
                  <h2 className="text-xl font-bold">Registered Teams ({teams.length})</h2>
                </div>
                {teams.length > 0 && (
                  <button
                    onClick={clearAllData}
                    className="px-4 py-2 text-sm bg-destructive/20 text-destructive border border-destructive/30 rounded-lg hover:bg-destructive/30 transition-all"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {isLoading ? (
                <div className="text-center py-12">
                  <Loader2 className="w-12 h-12 mx-auto mb-3 animate-spin text-primary" />
                  <p className="text-muted-foreground">Loading teams...</p>
                </div>
              ) : teams.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No teams registered yet. Upload team data above.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                  {groups.map((group) => {
                    const groupTeams = teams.filter((t) => t.group_name === group)
                    if (groupTeams.length === 0) return null

                    return (
                      <div key={group} className="space-y-2">
                        <h3 className="text-sm font-semibold text-primary sticky top-0 bg-card py-2">
                          Group {group} ({groupTeams.length} teams)
                        </h3>
                        {groupTeams.map((team) => (
                          <div
                            key={team.id || team.leader_uid}
                            className="bg-muted rounded-xl p-4 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/50 to-accent/50 flex items-center justify-center font-bold">
                                {team.team_name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-semibold">{team.team_name}</p>
                                <p className="text-xs text-muted-foreground font-mono">
                                  UID: {team.leader_uid}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="inline-block px-3 py-1 bg-primary/20 text-primary text-xs font-semibold rounded-full">
                                Group {team.group_name}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-12 py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>FFAB E-SPORTS © 2026 • Tournament Management System</p>
        </div>
      </footer>
    </div>
  )
}
