import { defineStore } from 'pinia'
import { addFavoriteReq, removeFavoriteReq, type FavoriteAddParams } from '~/api/home/favorite'

const useFavoriteStore = defineStore('favoriteStore', () => {
  const addFavorite = async (params: FavoriteAddParams): Promise<number | null> => {
    const response = await addFavoriteReq(params)
    const favoriteId = Number(response?.data)
    return Number.isInteger(favoriteId) && favoriteId > 0 ? favoriteId : null
  }

  const removeFavorite = async (favoriteId: number) => {
    await removeFavoriteReq({ favoriteId })
  }

  return {
    addFavorite,
    removeFavorite,
  }
})

export default useFavoriteStore
