<!-- god_rules:start -->
# Directory
You will work in this directory only.

# Workspace (or Worktree)
If working with multiple workspaces, please don't forget to add the workspace also to the VSCode folder directory. If workspace/worktree is not needed anymore, please don't hesitate to remove it.

# Git
You will use git branching guidelines [method]/[what] like feat/signup. NOT [who i.e. claude]/ etc.
For commit please do it like [method](optional-reference*): [Why not what. Maybe small what but should be why and it should be concise not convoluted. 1-3 sentences but can be longer depending on the context.]
Example: feat(spec-1-2): Added blue CTA to follow 60:30:10 design principle.
For the commit guidelines see it here: https://www.conventionalcommits.org/en/v1.0.0/

# Storage
Please remove temporary files after doing some stuff that is really temporary! We do not want a clutter in the codebase and outside of this codebase. Please double check every time you are doing something or at the end of the task.

# Environment
If you are running an environment or testing ground, once done please turn it off or clean it up. Like npm run dev should not have background process when done. If there is existing one, please try to use it first before creating a new one.

# Development
If creating a specs or plan, please write it in hierarchy like FLOW: [Flow Name] -> [Node 1: Name of step] -> `> Some description` -> L1, L2, L3, L4, L5
This is coming from Domain Driven Design where each mimics a real business operation system to match the application system.
Like:
```
# Flow 1: Customer Booking
Level 1: Landing Page
> User went to this page as the starting point. Like from search engine to this.
L1: Landing Page 
  L2: Navigation Menu
    L3: Login Button
      ... //L4 and L5 should talk about more in detail
  L2:
Node 2: Wants to Join
> Of course he will go here.
L1: Authentication feature
  L2: Login Form -> Auth
    L3: Login -> Email -> Password -> Confirm Password -> Button
      //L4 and L5 is like what color and what component and what kind of backend looks like.
  L2: Register -> Verification -> Auth
    ...
```
If a node like needs branching like it has two choices just use Node [nth].[nth] like that.
If flow will need or use the same components, just type Node [nth].[nth]/[Level] like L2: -> Node 2/L2  //Like let's say user is not yet logged then it maybe a modal or go to next page using this form.

You may or may not find it in skills of out party but plz have this kind of context in mind so even if different policy, your thinking is top down.

<!-- user_rules:end -->

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, code comments, or a pixel clone from a reference, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, UI, copy, or code comments: `antislop`: `.claude/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.claude/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.claude/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.claude/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.claude/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.claude/skills/antislop-code/SKILL.md`
- Pixel clone or measured design spec: `antislop-pixel`: `.claude/skills/antislop-pixel/SKILL.md`
Before starting UI, web, copy, or code comment work, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice. For a task with no UI, copy, interface, or comment surface, do not load or apply antislop and do not ask the mode question.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
