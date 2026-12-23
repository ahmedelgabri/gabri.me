{
  description = "gabri.me";
  inputs = {
    flake-parts.url = "github:hercules-ci/flake-parts";
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
  };

  outputs =
    inputs@{ flake-parts, ... }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      perSystem =
        { pkgs, ... }:
        let
          # Shared with CI, so it cannot build with other versions than this shell.
          toolchain = with pkgs; [
            nodejs
            pnpm
          ];
        in
        {
          devShells.ci = pkgs.mkShellNoCC { packages = toolchain; };

          devShells.default = pkgs.mkShell {
            name = "gabri.me";
            # wrangler is deliberately absent: it is a pinned pnpm
            # devDependency, so `pnpm exec wrangler` matches what CI deploys
            # with, and a second copy from nixpkgs would drift from it.
            buildInputs =
              toolchain
              ++ (with pkgs; [
                actionlint
                astro-language-server
                cf
              ]);
            shellHook = "";
          };
        };
    };
}
