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

          devShells.perf = pkgs.mkShellNoCC {
            packages = toolchain ++ [ pkgs.openssl ];
            PLAYWRIGHT_DRIVER = pkgs.playwright-driver;
            PLAYWRIGHT_BROWSERS_PATH = pkgs.playwright-driver.browsers-chromium;
          };

          devShells.default = pkgs.mkShell {
            name = "gabri.me";
            # Inside this repo `cf` hands over to the pinned pnpm
            # devDependency, so it matches what CI deploys with.
            buildInputs =
              toolchain
              ++ (with pkgs; [
                actionlint
                astro-language-server
                cf
              ]);
            # A fresh cache costs more than it saves on a one-off CI run.
            shellHook = ''
              export NODE_COMPILE_CACHE="''${NODE_COMPILE_CACHE:-$PWD/node_modules/.cache/node}"
            '';
          };
        };
    };
}
