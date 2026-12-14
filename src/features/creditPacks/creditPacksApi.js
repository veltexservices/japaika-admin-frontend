import { createAsyncThunk } from '@reduxjs/toolkit'
import api from '@/lib/api'

export const fetchCreditPacksThunk = createAsyncThunk(
  'creditPacks/fetchCreditPacks',
  async (
    { pack_type, is_active, include_deleted } = {},
    { rejectWithValue }
  ) => {
    try {
      const params = {}
      if (pack_type && pack_type !== 'all') {
        params.pack_type = pack_type
      }
      if (is_active !== undefined && is_active !== 'all' && is_active !== '') {
        params.is_active = is_active
      }
      if (include_deleted) {
        params.include_deleted = 'true'
      }
      const { data } = await api.get('/credit-packs', { params })
      return data?.data?.packs || []
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Failed to retrieve credit packs.'
      )
    }
  }
)

export const fetchCreditPackByIdThunk = createAsyncThunk(
  'creditPacks/fetchCreditPackById',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/credit-packs/${id}`)
      return data?.data?.pack || data?.data
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Failed to retrieve credit pack details.'
      )
    }
  }
)

export const createCreditPackThunk = createAsyncThunk(
  'creditPacks/createCreditPack',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/credit-packs', payload)
      return data?.data?.pack || data?.data
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Failed to create credit pack.'
      )
    }
  }
)

export const updateCreditPackThunk = createAsyncThunk(
  'creditPacks/updateCreditPack',
  async ({ id, packData }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/credit-packs/${id}`, packData)
      return data?.data?.pack || data?.data || { id, ...packData }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Failed to update credit pack.'
      )
    }
  }
)

export const deleteCreditPackThunk = createAsyncThunk(
  'creditPacks/deleteCreditPack',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/credit-packs/${id}`)
      return { id, message: data?.message }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Failed to delete credit pack.'
      )
    }
  }
)
