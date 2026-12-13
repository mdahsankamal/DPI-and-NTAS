import axios from "axios"

const baseURL = process.env.NEXT_PUBLIC_API_URL

if (!baseURL) {
  throw new Error("Missing required environment variable: NEXT_PUBLIC_API_URL")
}

const api = axios.create({
  baseURL,
})

export default api
