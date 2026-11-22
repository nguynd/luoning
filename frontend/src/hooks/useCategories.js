import { useEffect, useState } from 'react'
import client from '../api/client'

// Danh sach linh vuc lay tu backend (enum Category) -> them linh vuc chi sua 1 cho o backend,
// frontend tu hien theo (tranh lech BE/FE nhu cau tra loi cua ban ve "DATA")
export default function useCategories() {
  const [categories, setCategories] = useState([])

  useEffect(() => {
    client.get('/courses/categories')
      .then((response) => setCategories(response.data))
      .catch(() => {}) // loi thi o chon rong, backend van mac dinh OTHER
  }, [])

  return categories
}
