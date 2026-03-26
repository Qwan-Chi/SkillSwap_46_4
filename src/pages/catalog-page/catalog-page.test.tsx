import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { CatalogPage } from './catalog-page';
import catalogReducer, {
  setUsers,
  setSkills,
  setCities,
  setLoading,
} from '@/services/slices/catalogSlice';
import skillsReducer, { setSelectedCategory } from '@/services/slices/skillsSlice';
import authReducer from '@/services/slices/authSlice';
import favoritesReducer from '@/services/slices/favoritesSlice';
import requestsReducer from '@/services/slices/requestsSlice';

jest.mock('@/services/hooks/useLoadCatalogData', () => ({
  useLoadCatalogData: () => {},
}));

jest.mock('@/components/FilterSidebar', () => ({
  FilterSidebar: ({ onCategoryChange }: { onCategoryChange?: (slug: string) => void }) => (
    <div data-testid="filter-sidebar">
      <button onClick={() => onCategoryChange?.('languages')}>select-languages</button>
      <button onClick={() => onCategoryChange?.('')}>select-all</button>
    </div>
  ),
}));

jest.mock('@/components/ui', () => ({
  UserCard: ({ name }: { name: string }) => <div data-testid="user-card">{name}</div>,
  CatalogLoading: () => <div>Loading</div>,
  CatalogError: () => <div>Error</div>,
  CatalogEmpty: () => <div>Empty</div>,
}));

jest.mock('./components', () => ({
  CatalogLoading: () => <div>Loading</div>,
  CatalogError: () => <div>Error</div>,
  CatalogEmpty: () => <div data-testid="catalog-empty">Ничего не найдено</div>,
}));

const mockSkills = [
  {
    id: 1,
    title: 'Иностранные языки',
    slug: 'languages',
    icon: 'languages.svg',
    subcategories: [{ id: 101, title: 'Английский' }],
  },
  {
    id: 2,
    title: 'Бизнес и карьера',
    slug: 'business',
    icon: 'business.svg',
    subcategories: [{ id: 201, title: 'Маркетинг' }],
  },
  {
    id: 3,
    title: 'Здоровье и лайфстайл',
    slug: 'health',
    icon: 'health.svg',
    subcategories: [{ id: 301, title: 'Йога' }],
  },
];

const mockUsers = [
  {
    id: 1,
    name: 'Иван',
    userAvatar: '',
    cityId: 1,
    gender: 'male',
    birthday: '1990-01-01',
    about: '',
    skillsTeach: [
      { id: 1001, customTitle: 'Английский', subcategoryId: 101, description: '', images: [] },
    ],
    skillsLearn: [],
    likes: 0,
    createdAt: '2026-01-01',
  },
  {
    id: 2,
    name: 'Анна',
    userAvatar: '',
    cityId: 1,
    gender: 'female',
    birthday: '1992-01-01',
    about: '',
    skillsTeach: [
      { id: 1002, customTitle: 'Маркетинг', subcategoryId: 201, description: '', images: [] },
    ],
    skillsLearn: [],
    likes: 0,
    createdAt: '2026-01-01',
  },
];

function makeStore() {
  return configureStore({
    reducer: {
      catalog: catalogReducer,
      skills: skillsReducer,
      auth: authReducer,
      favorites: favoritesReducer,
      requests: requestsReducer,
    },
  });
}

function renderPage(store = makeStore()) {
  store.dispatch(setUsers(mockUsers));
  store.dispatch(setSkills(mockSkills));
  store.dispatch(setCities([{ id: 1, name: 'Москва' }]));
  store.dispatch(setLoading(false));

  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter>
          <CatalogPage />
        </MemoryRouter>
      </Provider>
    ),
  };
}

describe('CatalogPage — фильтрация по категории', () => {
  it('показывает всех пользователей без фильтра категории', () => {
    renderPage();
    expect(screen.getByText('Иван')).toBeInTheDocument();
    expect(screen.getByText('Анна')).toBeInTheDocument();
  });

  it('фильтрует пользователей при выборе категории', async () => {
    const { store } = renderPage();

    await act(async () => {
      store.dispatch(setSelectedCategory('languages'));
    });

    expect(screen.getByText('Иван')).toBeInTheDocument();
    expect(screen.queryByText('Анна')).not.toBeInTheDocument();
  });

  it('показывает пустой список при отсутствии совпадений', async () => {
    const { store } = renderPage();

    await act(async () => {
      store.dispatch(setSelectedCategory('health'));
    });

    expect(screen.queryByText('Иван')).not.toBeInTheDocument();
    expect(screen.queryByText('Анна')).not.toBeInTheDocument();
    expect(screen.getByTestId('catalog-empty')).toBeInTheDocument();
  });

  it('сбрасывает фильтр и показывает всех пользователей', async () => {
    const { store } = renderPage();

    await act(async () => {
      store.dispatch(setSelectedCategory('languages'));
    });

    expect(screen.queryByText('Анна')).not.toBeInTheDocument();

    await act(async () => {
      store.dispatch(setSelectedCategory(''));
    });

    expect(screen.getByText('Иван')).toBeInTheDocument();
    expect(screen.getByText('Анна')).toBeInTheDocument();
  });

  it('учитывает skillsLearn при фильтрации по категории', async () => {
    const store = makeStore();
    const userWithLearn = { ...mockUsers[1], skillsTeach: [], skillsLearn: [101] };
    store.dispatch(setUsers([mockUsers[0], userWithLearn]));
    store.dispatch(setSkills(mockSkills));
    store.dispatch(setCities([{ id: 1, name: 'Москва' }]));
    store.dispatch(setLoading(false));

    render(
      <Provider store={store}>
        <MemoryRouter>
          <CatalogPage />
        </MemoryRouter>
      </Provider>
    );

    await act(async () => {
      store.dispatch(setSelectedCategory('languages'));
    });

    expect(screen.getByText('Иван')).toBeInTheDocument();
    expect(screen.getByText('Анна')).toBeInTheDocument();
  });
});
