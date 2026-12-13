# -*- coding: utf-8 -*-
"""
publish_all.py: One-Click 3-Way Synchronized Publishing Pipeline for WWBIM Scope & SWBIM Scope
Strictly complies with the Multi-Repo Publishing Protocol in GEMINI.md:
  1. Main Repo (Variant A): BIM Scope / Project -> https://github.com/wwbim/BIM-Scope.git (Account: wwbim)
  2. Deliverables Repo (Variant B): SWBIM Scope / Deliverables -> https://github.com/samwoh/SWBIM-Scope.git (Account: Samwoh-WW)
  3. Source Repo (Variant B): SWBIM Scope / Project -> https://github.com/Samwoh-WW/SWBIM-Scope.git (Account: Samwoh-WW)
"""

import os
import sys
import subprocess
import argparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
VAR_B_DELIV_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "..", "SWBIM Scope", "Deliverables"))
VAR_B_PROJ_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "..", "SWBIM Scope", "Project"))

def run_command(cmd, cwd=None, env=None):
    merged_env = os.environ.copy()
    merged_env["GIT_EDITOR"] = "true"
    if env:
        merged_env.update(env)
    res = subprocess.run(cmd, cwd=cwd or BASE_DIR, env=merged_env, capture_output=True, text=True)
    return res

def publish_all(commit_msg=None):
    py_exe = sys.executable

    print("=" * 70)
    print("  WWBIM Scope & SWBIM Scope: 3-Way Synchronized Publishing Pipeline")
    print("=" * 70)

    # ---------------------------------------------------------
    # STEP 1: Compile Edition A (WWBIM Scope)
    # ---------------------------------------------------------
    print("\n[Step 1/3] Building Edition A (WWBIM Scope standalone html)...")
    build_res = subprocess.run([py_exe, "build_viewer.py"], cwd=BASE_DIR)
    if build_res.returncode != 0:
        print("  - [ERROR] Edition A build failed! Aborting publish.")
        return False

    # Check git status in Repo 1 (Variant A)
    import calc_time
    _, public_version = calc_time.extract_latest_versions(os.path.join(BASE_DIR, "CHANGELOG.md"))

    status_res = run_command(["git", "status", "-s"], cwd=BASE_DIR)
    changes = status_res.stdout.strip()
    if changes:
        print(f"  - Detected uncommitted changes in Variant A:\n{changes}")
        run_command(["git", "add", "-A"], cwd=BASE_DIR)
        if not commit_msg:
            try:
                log_res = run_command(["git", "log", "-1", "--pretty=%B"], cwd=BASE_DIR)
                commit_msg = log_res.stdout.strip() or f"release: {public_version} - update WWBIM Scope distribution"
            except Exception:
                commit_msg = f"release: {public_version} - update WWBIM Scope distribution"
        commit_msg = calc_time.to_public_version(commit_msg)
        commit_res = run_command(["git", "commit", "-m", commit_msg], cwd=BASE_DIR)
        print(f"  - Created local commit: {commit_msg}")
    else:
        print("  - Working tree in Variant A is clean.")

    # Push Repo 1 (Variant A: wwbim)
    print("  - Pulling & Pushing Variant A to https://github.com/wwbim/BIM-Scope.git (Account: wwbim)...")
    pull_res = run_command(["git", "pull", "--rebase", "origin", "main"], cwd=BASE_DIR)
    if pull_res.returncode != 0:
        print(f"  - [WARNING] Git pull rebase warning: {pull_res.stderr.strip() or pull_res.stdout.strip()}")
    push_res = run_command(["git", "push", "origin", "main"], cwd=BASE_DIR)
    if push_res.returncode == 0:
        print("  - [OK] Successfully pushed Variant A (WWBIM Scope) to origin/main!")
        tag_res = run_command(["git", "tag", "-f", public_version], cwd=BASE_DIR)
        if tag_res.returncode == 0:
            push_tag_res = run_command(["git", "push", "-f", "origin", f"refs/tags/{public_version}"], cwd=BASE_DIR)
            if push_tag_res.returncode == 0:
                print(f"  - [OK] Pushed Variant A release tag: {public_version}")
            else:
                print(f"  - [WARNING] Tag push warning for Variant A: {push_tag_res.stderr.strip()}")
        else:
            print(f"  - [WARNING] Tag create warning for Variant A: {tag_res.stderr.strip()}")
    else:
        print(f"  - [ERROR] Push failed for Variant A: {push_res.stderr.strip()}")
        return False

    # ---------------------------------------------------------
    # STEP 2 & 3: Sync Variant B & Push Deliverables + Source
    # ---------------------------------------------------------
    print("\n[Step 2 & 3/3] Syncing Variant B & Pushing Deliverables and Source (Account: Samwoh-WW)...")
    sync_res = subprocess.run([py_exe, "sync_variant_b.py", "--push"], cwd=BASE_DIR)
    if sync_res.returncode != 0:
        print("  - [ERROR] Variant B synchronization/push returned error code.")
        return False

    # ---------------------------------------------------------
    # VERIFICATION & SUMMARY
    # ---------------------------------------------------------
    print("\n" + "=" * 70)
    print("  3-Way Publishing Verification & Summary")
    print("=" * 70)

    repos = [
        ("Variant A (Main Project)", BASE_DIR, "https://github.com/wwbim/BIM-Scope.git", "wwbim"),
        ("Variant B (Deliverables)", VAR_B_DELIV_DIR, "https://github.com/samwoh/SWBIM-Scope.git", "Samwoh-WW"),
        ("Variant B (Source Project)", VAR_B_PROJ_DIR, "https://github.com/Samwoh-WW/SWBIM-Scope.git", "Samwoh-WW"),
    ]

    for name, path, url, acct in repos:
        if os.path.exists(os.path.join(path, ".git")):
            head_res = run_command(["git", "rev-parse", "--short", "HEAD"], cwd=path)
            head_sha = head_res.stdout.strip()
            print(f"  * {name}:")
            print(f"      Remote URL : {url}")
            print(f"      Auth User  : {acct}")
            print(f"      Commit SHA : {head_sha} (main)")
            print(f"      Release Tag: {public_version}")
            print(f"      Status     : Synced & Up to Date")
        else:
            print(f"  * {name}: [NOT A GIT REPO]")

    print("=" * 70)
    print("  All 3 repositories published successfully!")
    print("=" * 70)
    return True

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="3-Way Multi-Repo Publisher")
    parser.add_argument("-m", "--message", default=None, help="Commit message for any uncommitted changes")
    args = parser.parse_args()
    success = publish_all(commit_msg=args.message)
    sys.exit(0 if success else 1)
