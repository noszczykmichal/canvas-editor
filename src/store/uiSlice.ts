import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  textColor: string;
  backgroundImage: string;
  imageBoxBackground: string;
  isTextFieldAdded: boolean;
  isBackdropOpen: boolean;
  isModalOpen: boolean;
}

const initialState: UiState = {
  textColor: "#353535",
  backgroundImage: "",
  imageBoxBackground: "",
  isTextFieldAdded: false,
  isBackdropOpen: false,
  isModalOpen: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setTextColor: (state, action: PayloadAction<string>) => ({
      ...state,
      textColor: action.payload,
    }),
    setBackgroundImage: (state, action) => ({
      ...state,
      backgroundImage: action.payload,
    }),
    setImageBoxBackground: (state, action) => ({
      ...state,
      imageBoxBackground: action.payload,
    }),
    setIsTextFieldAdded: (state, action: PayloadAction<boolean>) => ({
      ...state,
      isTextFieldAdded: action.payload,
    }),
    setIsBackdropOpen: (state, action: PayloadAction<boolean>) => ({
      ...state,
      isBackdropOpen: action.payload,
    }),
    setIsModalOpen: (state, action: PayloadAction<boolean>) => ({
      ...state,
      isModalOpen: action.payload,
    }),
  },
});

export const uiSliceActions = uiSlice.actions;
export default uiSlice;
