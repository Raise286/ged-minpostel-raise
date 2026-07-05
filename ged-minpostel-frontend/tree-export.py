import os

# Dossiers à ignorer
IGNORE_DIRS = {
    "node_modules",
    ".next",
    ".git",
    ".turbo",
    "dist",
    "build",
    ".vscode",
    ".idea"
}

# Fichiers à ignorer
IGNORE_FILES = {
    ".DS_Store"
}


def generate_tree(root_dir, prefix=""):
    entries = sorted(
        [
            entry
            for entry in os.listdir(root_dir)
            if entry not in IGNORE_DIRS
            and entry not in IGNORE_FILES
        ]
    )

    tree = []

    for index, entry in enumerate(entries):
        path = os.path.join(root_dir, entry)

        connector = "└── " if index == len(entries) - 1 else "├── "
        tree.append(prefix + connector + entry)

        if os.path.isdir(path):
            extension = "    " if index == len(entries) - 1 else "│   "
            tree.extend(generate_tree(path, prefix + extension))

    return tree


def main():
    project_root = os.getcwd()

    project_name = os.path.basename(project_root)

    tree_lines = [project_name + "/"]
    tree_lines.extend(generate_tree(project_root))

    output_file = "project-architecture.txt"

    with open(output_file, "w", encoding="utf-8") as f:
        f.write("\n".join(tree_lines))

    print(f"Architecture exportée dans : {output_file}")


if __name__ == "__main__":
    main()