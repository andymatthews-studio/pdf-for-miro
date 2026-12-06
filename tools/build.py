import plistlib, uuid, os, shutil, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "dist"
NAME = "Convert PDF for Miro"

VERSION = (ROOT / "VERSION").read_text().strip()
js = (ROOT / "src" / "render_page.js").read_text().replace("@@VERSION@@", VERSION)
assert "\nEND_OF_JXA\n" not in js
sh = (ROOT / "src" / "convert.sh.in").read_text().replace("@@RENDER_PAGE_JS@@", js.rstrip("\n")).replace("@@VERSION@@", VERSION)
shutil.rmtree(OUT, ignore_errors=True)
OUT.mkdir()
(OUT / "convert.sh").write_text(sh)

_n = iter(range(100))
U = lambda: str(uuid.uuid5(uuid.NAMESPACE_URL, "pdf-for-miro/%d" % next(_n))).upper()  # stable, no diff noise

action = {
    "AMAccepts": {"Container": "List", "Optional": True, "Types": ["com.apple.cocoa.string"]},
    "AMActionVersion": "2.0.3",
    "AMApplication": ["Automator"],
    "AMParameterProperties": {k: {} for k in ["COMMAND_STRING", "CheckedForUserDefaultShell", "inputMethod", "shell", "source"]},
    "AMProvides": {"Container": "List", "Types": ["com.apple.cocoa.string"]},
    "ActionBundlePath": "/System/Library/Automator/Run Shell Script.action",
    "ActionName": "Run Shell Script",
    "ActionParameters": {
        "COMMAND_STRING": sh,
        "CheckedForUserDefaultShell": True,
        "inputMethod": 1,            # pass input as arguments
        "shell": "/bin/bash",
        "source": "",
    },
    "BundleIdentifier": "com.apple.RunShellScript",
    "CFBundleVersion": "2.0.3",
    "CanShowSelectedItemsWhenRun": False,
    "CanShowWhenRun": True,
    "Category": ["AMCategoryUtilities"],
    "Class Name": "RunShellScriptAction",
    "InputUUID": U(),
    "Keywords": ["Shell", "Script", "Command", "Run", "Unix"],
    "OutputUUID": U(),
    "UUID": U(),
    "UnlocalizedApplications": ["Automator"],
    "arguments": {
        "0": {"default value": 0, "name": "inputMethod", "required": "0", "type": "0", "uuid": "0"},
        "1": {"default value": False, "name": "CheckedForUserDefaultShell", "required": "0", "type": "0", "uuid": "1"},
        "2": {"default value": "", "name": "source", "required": "0", "type": "0", "uuid": "2"},
        "3": {"default value": "", "name": "COMMAND_STRING", "required": "0", "type": "0", "uuid": "3"},
        "4": {"default value": "/bin/sh", "name": "shell", "required": "0", "type": "0", "uuid": "4"},
    },
    "isViewVisible": 1,
    "location": "309.000000:316.000000",
    "nibPath": "/System/Library/Automator/Run Shell Script.action/Contents/Resources/Base.lproj/main.nib",
}

wflow = {
    "AMApplicationBuild": "523",
    "AMApplicationVersion": "2.10",
    "AMDocumentVersion": "2",
    "actions": [{"action": action, "isViewVisible": 1}],
    "connectors": {},
    "workflowMetaData": {
        "applicationBundleIDsByPath": {},
        "applicationPaths": [],
        "inputTypeIdentifier": "com.apple.Automator.fileSystemObject.PDF",
        "outputTypeIdentifier": "com.apple.Automator.nothing",
        "presentationMode": 15,
        "processesInput": False,
        "serviceInputTypeIdentifier": "com.apple.Automator.fileSystemObject.PDF",
        "serviceOutputTypeIdentifier": "com.apple.Automator.nothing",
        "serviceProcessesInput": False,
        "systemImageName": "NSActionTemplate",
        "useAutomaticInputType": False,
        "workflowTypeIdentifier": "com.apple.Automator.servicesMenu",
    },
}

info = {
    "NSServices": [{
        "NSBackgroundColorName": "background",
        "NSIconName": "NSActionTemplate",
        "NSMenuItem": {"default": NAME},
        "NSMessage": "runWorkflowAsService",
        "NSRequiredContext": {"NSApplicationIdentifier": "com.apple.finder"},
        "NSSendFileTypes": ["com.adobe.pdf"],
    }]
}

bundle = OUT / f"{NAME}.workflow" / "Contents"
bundle.mkdir(parents=True)
with open(bundle / "document.wflow", "wb") as f:
    plistlib.dump(wflow, f)
with open(bundle / "Info.plist", "wb") as f:
    plistlib.dump(info, f)

# Round-trip check
assert plistlib.load(open(bundle / "document.wflow", "rb"))["actions"][0]["action"]["ActionParameters"]["COMMAND_STRING"] == sh

shutil.copy(ROOT / "README.md", OUT / "README.md")
zpath = OUT / f"PDF for Miro v{VERSION}.zip"
with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted((OUT / f"{NAME}.workflow").rglob("*")):
        z.write(p, p.relative_to(OUT))
    z.write(OUT / "README.md", "README.md")
    z.write(ROOT / "CHANGELOG.md", "CHANGELOG.md")
    z.write(ROOT / "LICENSE", "LICENSE")
    (OUT / "render_page.js").write_text(js)
    z.write(OUT / "render_page.js", "source/render_page.js")
    z.write(OUT / "convert.sh", "source/convert.sh")
print("built", zpath)

# Committed copy of the built Quick Action, for direct download from the repo
wf = ROOT / "workflow" / f"{NAME}.workflow"
shutil.rmtree(wf, ignore_errors=True)
shutil.copytree(OUT / f"{NAME}.workflow", wf)
