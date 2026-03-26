import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';

import authReducer from '@/services/slices/authSlice';
import catalogReducer from '@/services/slices/catalogSlice';
import favoritesReducer from '@/services/slices/favoritesSlice';
import requestsReducer from '@/services/slices/requestsSlice';
import skillsReducer from '@/services/slices/skillsSlice';
import { getCities, getSkills, getUsers } from '@/utils/api';
import type { City, SkillCategory, UserDb } from '@/utils/types';

import CatalogPage from 'c:/Users/sonny/SkillSwap_46_4/src/pages/catalog-page/catalog-page';

jest.mock('@/utils/api', () => ({
  getSkills: jest.fn(),
  getCities: jest.fn(),
  getUsers: jest.fn(),
}));

jest.mock('@/components/FilterSidebar', () => ({
  FilterSidebar: ({ activeFiltersCount }: { activeFiltersCount: number }) => (
    <div data-testid="filter-sidebar">
      <span data-testid="active-filters-count">{activeFiltersCount}</span>
    </div>
  ),
}));

jest.mock('@/components/ui', () => ({
  Button: ({
    children,
    type = 'button',
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) => (
    <button type={type} {...props}>
      {children}
    </button>
  ),
  CardSection: ({
    title,
    cards,
    buttonText,
    onActionClick,
  }: {
    title?: string;
    cards: Array<{ id: number; name: string }>;
    buttonText?: string;
    onActionClick?: () => void;
  }) => (
    <section data-testid={title ? `card-section-${title}` : 'card-section-results'}>
      {title ? <h2>{title}</h2> : null}

      <ol>
        {cards.map((card) => (
          <li key={card.id}>{card.name}</li>
        ))}
      </ol>

      {buttonText && onActionClick ? (
        <button type="button" onClick={onActionClick}>
          {buttonText}
        </button>
      ) : null}
    </section>
  ),
}));

const mockedGetSkills = getSkills as jest.MockedFunction<typeof getSkills>;
const mockedGetCities = getCities as jest.MockedFunction<typeof getCities>;
const mockedGetUsers = getUsers as jest.MockedFunction<typeof getUsers>;

const skills: SkillCategory[] = [
  {
    id: 1,
    title: 'Иностранные языки',
    icon: 'languages',
    slug: 'languages',
    subcategories: [
      { id: 10, title: 'Английский' },
      { id: 11, title: 'Испанский' },
    ],
  },
  {
    id: 2,
    title: 'Творчество и искусство',
    icon: 'art',
    slug: 'art',
    subcategories: [{ id: 20, title: 'Рисование' }],
  },
];

const cities: City[] = [
  { id: 1, name: 'Москва' },
  { id: 2, name: 'Казань' },
];

const users: UserDb[] = [
  {
    id: 1,
    name: 'Анна',
    userAvatar: '/anna.png',
    cityId: 1,
    gender: 'Женский',
    birthday: '1990-01-01',
    about: 'О себе',
    skillsTeach: [
      {
        id: 1,
        customTitle: 'Рисование акварелью',
        subcategoryId: 20,
        description: 'Научу рисовать',
        images: [],
      },
    ],
    skillsLearn: [10],
    likes: 5,
    createdAt: '2024-03-01',
  },
  {
    id: 2,
    name: 'Борис',
    userAvatar: '/boris.png',
    cityId: 2,
    gender: 'Мужской',
    birthday: '1988-06-10',
    about: 'Люблю языки',
    skillsTeach: [
      {
        id: 2,
        customTitle: 'Разговорный английский',
        subcategoryId: 10,
        description: 'Практика разговорной речи',
        images: [],
      },
    ],
    skillsLearn: [20],
    likes: 15,
    createdAt: '2024-04-01',
  },
  {
    id: 3,
    name: 'Вера',
    userAvatar: '/vera.png',
    cityId: 1,
    gender: 'Женский',
    birthday: '1992-04-12',
    about: 'Ищу обмен навыками',
    skillsTeach: [
      {
        id: 3,
        customTitle: 'Испанский для путешествий',
        subcategoryId: 11,
        description: 'Базовый испанский',
        images: [],
      },
    ],
    skillsLearn: [20],
    likes: 10,
    createdAt: '2024-02-01',
  },
];

const createTestStore = () =>
  configureStore({
    reducer: {
      favorites: favoritesReducer,
      catalog: catalogReducer,
      auth: authReducer,
      skills: skillsReducer,
      requests: requestsReducer,
    },
  });

const OutletContextStub = () => {
  const [searchQuery, setSearchQuery] = useState('');

  return <Outlet context={{ searchQuery, setSearchQuery }} />;
};

const renderPage = () =>
  render(
    <Provider store={createTestStore()}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<OutletContextStub />}>
            <Route path="/" element={<CatalogPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>
  );

describe('CatalogPage smoke', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();

    mockedGetSkills.mockResolvedValue(skills);
    mockedGetCities.mockResolvedValue(cities);
    mockedGetUsers.mockResolvedValue(users);
  });

  it('renders catalog page without crashing and shows cards', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Популярное' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Новое' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Рекомендуем' })).toBeInTheDocument();

    expect(screen.getByTestId('filter-sidebar')).toBeInTheDocument();

    const recommendedSection = screen.getByTestId('card-section-Рекомендуем');
    const recommendedCards = within(recommendedSection).getAllByRole('listitem');

    expect(recommendedCards.length).toBeGreaterThan(0);
    expect(within(recommendedSection).getByText('Анна')).toBeInTheDocument();
    expect(within(recommendedSection).getByText('Борис')).toBeInTheDocument();
  });

  it('renders filtered catalog results and keeps filters visible', async () => {
    localStorage.setItem(
      'catalogFilters',
      JSON.stringify({
        mode: 'all',
        gender: null,
        city: ['Москва'],
        skills: [],
      })
    );

    renderPage();

    expect(await screen.findByTestId('card-section-results')).toBeInTheDocument();
    expect(screen.getByTestId('filter-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('active-filters-count')).toHaveTextContent('1');

    const resultsSection = screen.getByTestId('card-section-results');
    const resultItems = within(resultsSection).getAllByRole('listitem');

    expect(resultItems).toHaveLength(2);
    expect(within(resultsSection).getByText('Анна')).toBeInTheDocument();
    expect(within(resultsSection).getByText('Вера')).toBeInTheDocument();
  });
});
