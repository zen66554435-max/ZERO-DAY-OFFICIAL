export type ToolCategory = 'Cybersecurity' | 'Programming' | 'Automation' | 'AI' | 'Web Development' | 'Open Source'
export type ProjectStatus = 'active' | 'completed' | 'research' | 'archived'
export type JoinRequestStatus = 'pending' | 'under_review' | 'accepted' | 'rejected'
export interface TeamMember { id:string; display_name:string; role:string; specialty:string|null; bio:string|null; avatar_url:string|null; github_url:string|null; sort_order:number }
export interface ToolItem { id:string; name:string; slug:string; description:string; category:ToolCategory; developer:string|null; version:string|null; github_url:string|null; demo_url:string|null; status:string; image_url:string|null; updated_at:string }
export interface ProjectItem { id:string; name:string; slug:string; description:string; technologies:string[]; github_url:string|null; preview_url:string|null; status:ProjectStatus; cover_url:string|null; published_at:string|null }