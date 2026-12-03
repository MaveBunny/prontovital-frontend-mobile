import api, { setMemoryToken } from "./httpClient";

let currentBaseUrl = api.defaults.baseURL;

export const setApiBaseUrl = (url) => {
  if (url) {
    currentBaseUrl = url;
    api.defaults.baseURL = url;
  }
};

export const getApiBaseUrl = () => currentBaseUrl;

export const setAuthToken = (token) => {
  setMemoryToken(token);
};

export const getAuthToken = () => null;
