import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Skill, SkillOffer } from '@/utils/types';

export interface SkillsState {
  items: Skill[];
  searchQuery: string;
  selectedCategory: string;
  offers: SkillOffer[];
}

export const initialState: SkillsState = {
  items: [],
  searchQuery: '',
  selectedCategory: '',
  offers: [],
};

export const skillsSlice = createSlice({
  name: 'skills',
  initialState,
  reducers: {
    setSkills(state, action: PayloadAction<Skill[]>) {
      state.items = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setSelectedCategory(state, action: PayloadAction<string>) {
      state.selectedCategory = action.payload;
    },
    resetFilters(state) {
      state.searchQuery = '';
      state.selectedCategory = '';
    },
    addSkillOffer(state, action: PayloadAction<SkillOffer>) {
      state.offers.unshift(action.payload);
    },
  },
});

export const { setSkills, setSearchQuery, setSelectedCategory, resetFilters, addSkillOffer } =
  skillsSlice.actions;
export default skillsSlice.reducer;
