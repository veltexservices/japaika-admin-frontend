import { createSlice } from '@reduxjs/toolkit'
import {
  fetchCreditPacksThunk,
  fetchCreditPackByIdThunk,
  createCreditPackThunk,
  updateCreditPackThunk,
  deleteCreditPackThunk,
} from './creditPacksApi'

const PACK_TYPE_ORDER = {
  questions: 0,
  report_pack: 1,
  yearly_forecast: 2,
}

function sortCreditPacks(list) {
  return list.sort((a, b) => {
    const typeA = PACK_TYPE_ORDER[a.pack_type] ?? 99
    const typeB = PACK_TYPE_ORDER[b.pack_type] ?? 99
    if (typeA !== typeB) return typeA - typeB
    return (a.sort_order ?? 0) - (b.sort_order ?? 0)
  })
}

const creditPacksSlice = createSlice({
  name: 'creditPacks',
  initialState: {
    packs: [],
    selectedPack: null,
    loadingList: false,
    loadingDetails: false,
    isSubmitting: false,
    deletingId: null,
    error: null,
  },
  reducers: {
    clearCreditPacksError: (state) => {
      state.error = null
    },
    clearSelectedCreditPack: (state) => {
      state.selectedPack = null
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchCreditPacksThunk
      .addCase(fetchCreditPacksThunk.pending, (state) => {
        state.loadingList = true
        state.error = null
      })
      .addCase(fetchCreditPacksThunk.fulfilled, (state, action) => {
        state.loadingList = false
        state.packs = sortCreditPacks([...(action.payload || [])])
      })
      .addCase(fetchCreditPacksThunk.rejected, (state, action) => {
        state.loadingList = false
        state.error = action.payload
      })

      // fetchCreditPackByIdThunk
      .addCase(fetchCreditPackByIdThunk.pending, (state) => {
        state.loadingDetails = true
        state.error = null
      })
      .addCase(fetchCreditPackByIdThunk.fulfilled, (state, action) => {
        state.loadingDetails = false
        state.selectedPack = action.payload || null
      })
      .addCase(fetchCreditPackByIdThunk.rejected, (state, action) => {
        state.loadingDetails = false
        state.error = action.payload
      })

      // createCreditPackThunk
      .addCase(createCreditPackThunk.pending, (state) => {
        state.isSubmitting = true
        state.error = null
      })
      .addCase(createCreditPackThunk.fulfilled, (state, action) => {
        state.isSubmitting = false
        if (action.payload) {
          state.packs.push(action.payload)
          sortCreditPacks(state.packs)
        }
      })
      .addCase(createCreditPackThunk.rejected, (state, action) => {
        state.isSubmitting = false
        state.error = action.payload
      })

      // updateCreditPackThunk
      .addCase(updateCreditPackThunk.pending, (state) => {
        state.isSubmitting = true
        state.error = null
      })
      .addCase(updateCreditPackThunk.fulfilled, (state, action) => {
        state.isSubmitting = false
        const updated = action.payload
        const index = state.packs.findIndex((p) => p.id === updated.id)
        if (index !== -1) {
          state.packs[index] = { ...state.packs[index], ...updated }
          sortCreditPacks(state.packs)
        }
      })
      .addCase(updateCreditPackThunk.rejected, (state, action) => {
        state.isSubmitting = false
        state.error = action.payload
      })

      // deleteCreditPackThunk
      .addCase(deleteCreditPackThunk.pending, (state, action) => {
        state.deletingId = action.meta.arg
      })
      .addCase(deleteCreditPackThunk.fulfilled, (state, action) => {
        state.deletingId = null
        state.packs = state.packs.filter((p) => p.id !== action.payload.id)
      })
      .addCase(deleteCreditPackThunk.rejected, (state, action) => {
        state.deletingId = null
        state.error = action.payload
      })
  },
})

export const { clearCreditPacksError, clearSelectedCreditPack } =
  creditPacksSlice.actions
export default creditPacksSlice.reducer
