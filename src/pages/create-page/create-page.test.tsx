import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import CreatePage from './create-page';
import skillsReducer from '@/services/slices/skillsSlice';
import authReducer from '@/services/slices/authSlice';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const mockNavigate = jest.fn();

jest.mock('@/assets/icons/gallery-add.svg', () => ({ default: 'gallery-add-icon.svg' }));
jest.mock('@/assets/icons/cross.svg', () => ({ default: 'cross-icon.svg' }));
jest.mock('@/assets/illustrations/school-board.svg', () => ({ default: 'school-board.svg' }));

jest.mock('@/components/ui', () => ({
  Button: ({
    children,
    onClick,
    type,
    className,
    variant,
    disabled,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    type?: 'submit' | 'reset' | 'button';
    className?: string;
    variant?: string;
    disabled?: boolean;
  }) => (
    <button
      onClick={onClick}
      type={type}
      className={className}
      data-variant={variant}
      disabled={disabled}
    >
      {children}
    </button>
  ),
  InputBaseContainerUI: ({
    label,
    children,
    id,
    error,
    hint,
  }: {
    label: string;
    children: React.ReactNode;
    id: string;
    error?: string;
    hint?: string;
  }) => (
    <div data-testid={`input-container-${id}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span role="alert">{error}</span>}
      {hint && <span>{hint}</span>}
    </div>
  ),
  InputUI: ({
    id,
    type,
    placeholder,
    ...rest
  }: {
    id: string;
    type: string;
    placeholder: string;
    [key: string]: unknown;
  }) => (
    <input id={id} type={type} placeholder={placeholder} data-testid={`input-${id}`} {...rest} />
  ),
  SelectInputUI: ({
    id,
    label,
    placeholder,
    isOpen,
    inputValue,
    filteredOptions,
    shouldShowClear,
    handleInputChange,
    handleInputFocus,
    handleActionClick,
    handleSelectOption,
    clearIconSrc,
    actionAriaLabel,
    error,
  }: {
    id: string;
    label: string;
    placeholder: string;
    isOpen: boolean;
    inputValue: string;
    filteredOptions: Array<{ id: number; name: string }>;
    shouldShowClear: boolean;
    handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleInputFocus: () => void;
    handleActionClick: () => void;
    handleSelectOption: (option: { id: number; name: string }) => void;
    clearIconSrc?: string;
    actionAriaLabel: string;
    error?: string;
  }) => (
    <div data-testid={`select-${id}`}>
      <label htmlFor={`${id}-input`}>{label}</label>
      <input
        id={`${id}-input`}
        data-testid={`select-input-${id}`}
        value={inputValue}
        placeholder={placeholder}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
      />
      <button
        data-testid={`select-action-${id}`}
        onClick={handleActionClick}
        aria-label={actionAriaLabel}
      >
        {shouldShowClear && clearIconSrc && '✕'}
      </button>
      {isOpen && (
        <ul data-testid={`select-dropdown-${id}`}>
          {filteredOptions.map((option) => (
            <li
              key={option.id}
              data-testid={`select-option-${option.id}`}
              onClick={() => handleSelectOption(option)}
            >
              {option.name}
            </li>
          ))}
        </ul>
      )}
      {error && <span role="alert">{error}</span>}
    </div>
  ),
}));

function makeStore(authUser?: { id: number; name: string; userAvatar: string }) {
  return configureStore({
    reducer: {
      skills: skillsReducer,
      auth: authReducer,
    },
    preloadedState: {
      auth: {
        user: authUser ?? null,
        isAuthenticated: Boolean(authUser),
      },
    },
  });
}

function renderPage(store = makeStore()) {
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter>
          <CreatePage />
        </MemoryRouter>
      </Provider>
    ),
  };
}

describe('CreatePage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Рендеринг', () => {
    it('должен рендерить страницу без ошибок', () => {
      renderPage();
      expect(screen.getByLabelText('Форма создания навыка')).toBeInTheDocument();
      expect(screen.getByLabelText('О создании навыка')).toBeInTheDocument();
    });

    it('должен отображать все поля формы', () => {
      renderPage();
      expect(screen.getByLabelText('Название навыка')).toBeInTheDocument();
      expect(screen.getByText('Могу научить')).toBeInTheDocument();
      expect(screen.getByText('Хочу научиться')).toBeInTheDocument();
      expect(screen.getByTestId('select-category')).toBeInTheDocument();
      expect(screen.getByLabelText(/Описание/)).toBeInTheDocument();
      expect(screen.getByText('Перетащите или выберите изображение навыка')).toBeInTheDocument();
      expect(screen.getByLabelText(/Теги/)).toBeInTheDocument();
    });

    it('должен отображать изображение и текст в info секции', () => {
      renderPage();
      expect(screen.getByAltText('Доска навыков')).toBeInTheDocument();
      expect(screen.getByText('Еще больше навыков!')).toBeInTheDocument();
    });
  });

  describe('Submit заблокирован при ошибках', () => {
    it('кнопка Submit заблокирована при пустой форме', async () => {
      renderPage();
      const submitBtn = screen.getByText('Создать навык');
      expect(submitBtn).toBeDisabled();
    });

    it('кнопка Submit разблокируется после заполнения обязательных полей', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(screen.getByTestId('input-skillName'), {
          target: { value: 'Мой навык' },
        });
        fireEvent.focus(screen.getByTestId('select-input-category'));
      });

      await waitFor(() =>
        expect(screen.getByTestId('select-dropdown-category')).toBeInTheDocument()
      );

      await act(async () => {
        fireEvent.click(screen.getByTestId('select-option-1'));
      });

      await waitFor(() => {
        expect(screen.getByText('Создать навык')).not.toBeDisabled();
      });
    });
  });

  describe('Валидация — название', () => {
    it('показывает ошибку если название короче 3 символов', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(screen.getByTestId('input-skillName'), { target: { value: 'аб' } });
        fireEvent.blur(screen.getByTestId('input-skillName'));
      });

      await waitFor(() => {
        expect(screen.getByText('Минимум 3 символа')).toBeInTheDocument();
      });
    });

    it('показывает ошибку если название длиннее 50 символов', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(screen.getByTestId('input-skillName'), {
          target: { value: 'а'.repeat(51) },
        });
        fireEvent.blur(screen.getByTestId('input-skillName'));
      });

      await waitFor(() => {
        expect(screen.getByText('Максимум 50 символов')).toBeInTheDocument();
      });
    });

    it('не показывает ошибку при допустимой длине названия', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(screen.getByTestId('input-skillName'), {
          target: { value: 'Рисование' },
        });
        fireEvent.blur(screen.getByTestId('input-skillName'));
      });

      await waitFor(() => {
        expect(screen.queryByText('Минимум 3 символа')).not.toBeInTheDocument();
        expect(screen.queryByText('Максимум 50 символов')).not.toBeInTheDocument();
      });
    });
  });

  describe('Валидация — описание', () => {
    it('показывает ошибку если описание длиннее 500 символов', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(
          screen.getByPlaceholderText(
            'Коротко опишите, чему можете научить или чему хотите научиться'
          ),
          { target: { value: 'а'.repeat(501) } }
        );
      });

      await waitFor(() => {
        expect(screen.getByText('Максимум 500 символов')).toBeInTheDocument();
      });
    });
  });

  describe('Валидация — изображение', () => {
    it('показывает ошибку при загрузке файла неверного типа', async () => {
      renderPage();

      const file = new File(['content'], 'image.gif', { type: 'image/gif' });
      const fileInput = document.getElementById('imageUpload') as HTMLInputElement;

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(screen.getByText('Допустимы только JPEG и PNG')).toBeInTheDocument();
      });
    });

    it('показывает ошибку при загрузке файла > 2 МБ', async () => {
      renderPage();

      const largeContent = new Uint8Array(3 * 1024 * 1024);
      const file = new File([largeContent], 'large.jpg', { type: 'image/jpeg' });
      const fileInput = document.getElementById('imageUpload') as HTMLInputElement;

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(screen.getByText('Файл не должен превышать 2 МБ')).toBeInTheDocument();
      });
    });
  });

  describe('Теги', () => {
    it('позволяет добавить тег и показывает его', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(screen.getByLabelText(/Теги/), { target: { value: 'react' } });
        fireEvent.click(screen.getByLabelText('Добавить тег'));
      });

      await waitFor(() => {
        expect(screen.getByText('react')).toBeInTheDocument();
      });
    });

    it('не позволяет добавить больше 5 тегов', async () => {
      renderPage();

      for (let i = 1; i <= 5; i++) {
        await act(async () => {
          fireEvent.change(screen.getByLabelText(/Теги/), { target: { value: `tag${i}` } });
          fireEvent.click(screen.getByLabelText('Добавить тег'));
        });
      }

      await waitFor(() => {
        expect(screen.getByLabelText('Добавить тег')).toBeDisabled();
      });
    });

    it('позволяет удалить тег', async () => {
      renderPage();

      await act(async () => {
        fireEvent.change(screen.getByLabelText(/Теги/), { target: { value: 'react' } });
        fireEvent.click(screen.getByLabelText('Добавить тег'));
      });

      await waitFor(() => expect(screen.getByText('react')).toBeInTheDocument());

      await act(async () => {
        fireEvent.click(screen.getByLabelText('Удалить тег react'));
      });

      await waitFor(() => {
        expect(screen.queryByText('react')).not.toBeInTheDocument();
      });
    });
  });

  describe('Радио-кнопки', () => {
    it('должен иметь выбранный тип "Могу научить" по умолчанию', () => {
      renderPage();
      const teachRadio = screen.getByLabelText('Могу научить') as HTMLInputElement;
      const learnRadio = screen.getByLabelText('Хочу научиться') as HTMLInputElement;
      expect(teachRadio.checked).toBe(true);
      expect(learnRadio.checked).toBe(false);
    });

    it('переключает тип при выборе "Хочу научиться"', () => {
      renderPage();
      const teachRadio = screen.getByLabelText('Могу научить') as HTMLInputElement;
      const learnRadio = screen.getByLabelText('Хочу научиться') as HTMLInputElement;
      fireEvent.click(learnRadio);
      expect(teachRadio.checked).toBe(false);
      expect(learnRadio.checked).toBe(true);
    });
  });

  describe('Выбор категории', () => {
    it('должен открывать список категорий при фокусе', () => {
      renderPage();
      fireEvent.focus(screen.getByTestId('select-input-category'));
      expect(screen.getByTestId('select-dropdown-category')).toBeInTheDocument();
    });

    it('должен выбирать категорию при клике', () => {
      renderPage();
      fireEvent.focus(screen.getByTestId('select-input-category'));
      fireEvent.click(screen.getByText('Бизнес и карьера'));
      expect(screen.getByTestId('select-input-category')).toHaveValue('Бизнес и карьера');
    });
  });

  describe('Успешная отправка формы', () => {
    it('диспатчит addSkillOffer и делает редирект при валидных данных', async () => {
      const store = makeStore({ id: 1, name: 'Тест', userAvatar: '' });
      renderPage(store);

      await act(async () => {
        fireEvent.change(screen.getByTestId('input-skillName'), {
          target: { value: 'Рисование акварелью' },
        });
        fireEvent.focus(screen.getByTestId('select-input-category'));
      });

      await waitFor(() =>
        expect(screen.getByTestId('select-dropdown-category')).toBeInTheDocument()
      );

      await act(async () => {
        fireEvent.click(screen.getByTestId('select-option-1'));
      });

      await waitFor(() => expect(screen.getByText('Создать навык')).not.toBeDisabled());

      await act(async () => {
        fireEvent.click(screen.getByText('Создать навык'));
      });

      await waitFor(() => {
        const offers = store.getState().skills.offers;
        expect(offers).toHaveLength(1);
        expect(offers[0].title).toBe('Рисование акварелью');
        expect(offers[0].category).toBe('business');
        expect(offers[0].type).toBe('teach');
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });
  });
});
