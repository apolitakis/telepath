# Setup for Alex

**1. Put this folder on GitHub**

Create a new **private** repo called `telepath` on github.com and leave it empty. Then in Terminal:

```bash
cd ~/Documents/telepath
git init -b main
git add -A
git commit -m "Spec and starting files"
git remote add origin https://github.com/apolitakis/telepath.git
git push -u origin main
```

Then make sure the Claude GitHub App can reach the new repo: https://github.com/settings/installations

**2. Create the Claude Code project**

- Add the `telepath` repo, and `virulent` too, so threads can read and copy from it
- Pick the cloud environment you made for Virulent. If it's gone, its setup script is `setup/environment.sh`
- Threads: Opus, high effort
- Project instructions: paste `setup/PROJECT_INSTRUCTIONS.txt`. Delete any permission you don't want to give again

**3. Start it**

Send the text in `setup/FIRST_MESSAGE.txt`.
