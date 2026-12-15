import axios from "axios"

const apiHost = process.env.NEXT_PUBLIC_API_HOST
const baseURL =
  process.env.NEXT_PUBLIC_API_URL ||
  (apiHost ? `https://${apiHost}/api` : undefined)

if (!baseURL) {
  throw new Error(
    "Set NEXT_PUBLIC_API_URL or NEXT_PUBLIC_API_HOST to configure the API.",
  )
}

const api = axios.create({
  baseURL,
})

export default api
