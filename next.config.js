/** @type {import('next').NextConfig} */
// GitHub Pages = só arquivos estáticos: export vira a pasta out/ pronta pra hospedar.
// basePath: "/sagazxsitex" pra repo de projeto; "" pra repo usuario.github.io
// (o workflow .github/workflows/pages.yml calcula isso sozinho a partir do nome do repo).
const basePath =
  process.env.NEXT_PUBLIC_BASE_PATH !== undefined
    ? process.env.NEXT_PUBLIC_BASE_PATH
    : "/sagazxsitex"

const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: basePath || undefined,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
}

module.exports = nextConfig
