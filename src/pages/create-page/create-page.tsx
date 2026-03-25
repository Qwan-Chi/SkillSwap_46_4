import React, { useRef, useMemo, useState, KeyboardEvent } from 'react';
import { useForm, Controller } from 'react-hook-form';
import type { Resolver, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/services/hooks';
import { addSkillOffer } from '@/services/slices/skillsSlice';
import styles from './create-page.module.scss';
import { Button, InputBaseContainerUI, InputUI, SelectInputUI } from '@/components/ui';
import galleryAddIcon from '@/assets/icons/gallery-add.svg';
import type { TSelectOption, SkillCategorySlug, SkillType } from '@/utils/types';
import crossIcon from '@/assets/icons/cross.svg';
import SchoolBoard from '@/assets/illustrations/school-board.svg';

const CATEGORY_OPTIONS: TSelectOption[] = [
  { id: 1, name: 'Бизнес и карьера' },
  { id: 2, name: 'Иностранные языки' },
  { id: 3, name: 'Дом и уют' },
  { id: 4, name: 'Творчество и искусств' },
  { id: 5, name: 'Образование и развитие' },
  { id: 6, name: 'Здоровье и лайфстайл' },
];

const CATEGORY_SLUG_MAP: Record<number, SkillCategorySlug> = {
  1: 'business',
  2: 'languages',
  3: 'home',
  4: 'art',
  5: 'education',
  6: 'health',
};

const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_TAGS = 5;

const schema = yup.object({
  title: yup
    .string()
    .required('Название обязательно')
    .min(3, 'Минимум 3 символа')
    .max(50, 'Максимум 50 символов'),
  description: yup.string().max(500, 'Максимум 500 символов').optional(),
  type: yup
    .mixed<SkillType>()
    .oneOf(['teach', 'learn'], 'Выберите тип навыка')
    .required('Выберите тип навыка'),
  categoryId: yup
    .number()
    .typeError('Выберите категорию')
    .required('Выберите категорию')
    .positive('Выберите категорию'),
  image: yup
    .mixed<File>()
    .optional()
    .test('fileType', 'Допустимы только JPEG и PNG', (value) => {
      if (!value) return true;
      return value.type === 'image/jpeg' || value.type === 'image/png';
    })
    .test('fileSize', 'Файл не должен превышать 2 МБ', (value) => {
      if (!value) return true;
      return value.size <= MAX_IMAGE_SIZE_BYTES;
    }),
  tags: yup.array(yup.string().required()).max(MAX_TAGS, `Максимум ${MAX_TAGS} тегов`).optional(),
});

interface FormValues {
  title: string;
  description?: string;
  type: SkillType;
  categoryId: number;
  image?: File;
  tags?: string[];
}

export default function CreatePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const authUser = useAppSelector((state) => state.auth.user);

  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [categoryInputValue, setCategoryInputValue] = useState('');
  const [selectedCategoryOption, setSelectedCategoryOption] = useState<TSelectOption | null>(null);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(-1);
  const [tagInput, setTagInput] = useState('');

  const categoryRootRef = useRef<HTMLDivElement>(null);
  const categoryInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    resolver: yupResolver(schema) as unknown as Resolver<FormValues>,
    mode: 'onChange',
    defaultValues: {
      type: 'teach',
      tags: [],
    },
  });

  const tags = watch('tags') ?? [];

  const filteredCategoryOptions = useMemo(() => {
    if (!categoryInputValue.trim()) return CATEGORY_OPTIONS;
    return CATEGORY_OPTIONS.filter((opt) =>
      opt.name.toLowerCase().includes(categoryInputValue.toLowerCase())
    );
  }, [categoryInputValue]);

  const handleCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCategoryInputValue(e.target.value);
    setIsCategoryOpen(true);
    setActiveCategoryIndex(-1);
  };

  const handleCategoryInputFocus = () => setIsCategoryOpen(true);

  const handleCategoryInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isCategoryOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setIsCategoryOpen(true);
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveCategoryIndex((prev) =>
          prev < filteredCategoryOptions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveCategoryIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (activeCategoryIndex >= 0 && filteredCategoryOptions[activeCategoryIndex]) {
          handleSelectCategory(filteredCategoryOptions[activeCategoryIndex]);
        }
        break;
      case 'Escape':
        setIsCategoryOpen(false);
        setActiveCategoryIndex(-1);
        break;
    }
  };

  const handleSelectCategory = (option: TSelectOption) => {
    setSelectedCategoryOption(option);
    setCategoryInputValue(option.name);
    setIsCategoryOpen(false);
    setActiveCategoryIndex(-1);
    setValue('categoryId', option.id, { shouldValidate: true });
  };

  const handleCategoryActionClick = () => {
    if (selectedCategoryOption) {
      setSelectedCategoryOption(null);
      setCategoryInputValue('');
      setIsCategoryOpen(false);
      setActiveCategoryIndex(-1);
      setValue('categoryId', 0, { shouldValidate: true });
      categoryInputRef.current?.focus();
    } else {
      setIsCategoryOpen(!isCategoryOpen);
      if (!isCategoryOpen) categoryInputRef.current?.focus();
    }
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (!trimmed || tags.length >= MAX_TAGS) return;
    setValue('tags', [...tags, trimmed], { shouldValidate: true });
    setTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleRemoveTag = (index: number) => {
    setValue(
      'tags',
      tags.filter((_, i) => i !== index),
      { shouldValidate: true }
    );
  };

  const onSubmit: SubmitHandler<FormValues> = (data) => {
    const slug = CATEGORY_SLUG_MAP[data.categoryId] ?? 'other';
    const imageUrl = data.image ? URL.createObjectURL(data.image) : '';

    dispatch(
      addSkillOffer({
        id: Date.now(),
        title: data.title,
        description: data.description ?? '',
        category: slug,
        type: data.type as SkillType,
        tags: (data.tags ?? []) as string[],
        author: {
          id: authUser?.id ?? 0,
          name: authUser?.name ?? 'Аноним',
          avatar: authUser?.userAvatar ?? '',
        },
        imageUrl,
        isFavorite: false,
      })
    );

    navigate('/');
  };

  return (
    <main className={styles.container}>
      <div className={styles.content}>
        <section className={styles.formSection} aria-label="Форма создания навыка">
          <form className={styles.formContainer} onSubmit={handleSubmit(onSubmit)}>
            <div className={styles.fields}>
              <InputBaseContainerUI
                label="Название навыка"
                id="skillName"
                error={errors.title?.message}
              >
                <InputUI
                  id="skillName"
                  type="text"
                  placeholder="Введите название вашего навыка"
                  {...register('title')}
                />
              </InputBaseContainerUI>

              <div className={styles.radioGroup}>
                <label className={styles.radioLabel}>
                  <input
                    type="radio"
                    value="teach"
                    className={styles.radioInput}
                    {...register('type')}
                  />
                  <span className={styles.radioText}>Могу научить</span>
                </label>
                <label className={styles.radioLabel}>
                  <input
                    type="radio"
                    value="learn"
                    className={styles.radioInput}
                    {...register('type')}
                  />
                  <span className={styles.radioText}>Хочу научиться</span>
                </label>
              </div>

              <Controller
                name="categoryId"
                control={control}
                render={() => (
                  <SelectInputUI
                    id="category"
                    label="Категория"
                    placeholder="Выберите категорию"
                    error={errors.categoryId?.message}
                    isOpen={isCategoryOpen}
                    rootRef={categoryRootRef}
                    inputRef={categoryInputRef}
                    inputValue={categoryInputValue}
                    selectedOption={selectedCategoryOption}
                    filteredOptions={filteredCategoryOptions}
                    activeOptionIndex={activeCategoryIndex}
                    clearIconSrc={crossIcon}
                    shouldShowClear={Boolean(selectedCategoryOption)}
                    actionAriaLabel={
                      selectedCategoryOption ? 'Очистить категорию' : 'Открыть список категорий'
                    }
                    handleInputChange={handleCategoryInputChange}
                    handleInputFocus={handleCategoryInputFocus}
                    handleInputKeyDown={handleCategoryInputKeyDown}
                    handleActionClick={handleCategoryActionClick}
                    handleSelectOption={handleSelectCategory}
                  />
                )}
              />

              <div className={styles.textareaBlock}>
                <label htmlFor="description" className={styles.textareaLabel}>
                  Описание
                </label>
                <textarea
                  id="description"
                  className={styles.textarea}
                  placeholder="Коротко опишите, чему можете научить или чему хотите научиться"
                  {...register('description')}
                />
                {errors.description && (
                  <span className={styles.fieldError} role="alert">
                    {errors.description.message}
                  </span>
                )}
              </div>

              <div className={styles.uploadBlock}>
                <p className={styles.uploadText}>Перетащите или выберите изображение навыка</p>
                <Controller
                  name="image"
                  control={control}
                  render={({ field: { onChange, value } }) => (
                    <>
                      <input
                        type="file"
                        id="imageUpload"
                        accept="image/jpeg,image/png"
                        className={styles.fileInput}
                        onChange={(e) => onChange(e.target.files?.[0] ?? undefined)}
                      />
                      <label htmlFor="imageUpload" className={styles.uploadButton}>
                        <img
                          src={galleryAddIcon}
                          alt=""
                          aria-hidden="true"
                          className={styles.uploadIcon}
                        />
                        <span className={styles.uploadButtonText}>
                          {value ? value.name : 'Выбрать изображение'}
                        </span>
                      </label>
                      {value && <p className={styles.fileInfo}>Выбран файл: {value.name}</p>}
                    </>
                  )}
                />
                {errors.image && (
                  <span className={styles.fieldError} role="alert">
                    {errors.image.message}
                  </span>
                )}
              </div>

              <div className={styles.tagsBlock}>
                <label htmlFor="tagInput" className={styles.tagsLabel}>
                  Теги{' '}
                  <span className={styles.tagsHint}>
                    ({tags.length}/{MAX_TAGS})
                  </span>
                </label>
                <div className={styles.tagsInputRow}>
                  <input
                    id="tagInput"
                    type="text"
                    className={styles.tagInput}
                    placeholder="Добавить тег"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    disabled={tags.length >= MAX_TAGS}
                  />
                  <button
                    type="button"
                    className={styles.tagAddButton}
                    onClick={handleAddTag}
                    disabled={tags.length >= MAX_TAGS || !tagInput.trim()}
                    aria-label="Добавить тег"
                  >
                    +
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className={styles.tagsList}>
                    {tags.map((tag, i) => (
                      <span key={i} className={styles.tagChip}>
                        {tag}
                        <button
                          type="button"
                          className={styles.tagRemove}
                          onClick={() => handleRemoveTag(i)}
                          aria-label={`Удалить тег ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {errors.tags && (
                  <span className={styles.fieldError} role="alert">
                    {errors.tags.message}
                  </span>
                )}
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className={styles.submitButton}
              disabled={!isValid}
            >
              Создать навык
            </Button>
          </form>
        </section>

        <section className={styles.infoSection} aria-label="О создании навыка">
          <img src={SchoolBoard} alt="Доска навыков" className={styles.infoImage} />
          <div className={styles.infoText}>
            <h2 className={styles.infoTitle}>Еще больше навыков!</h2>
            <p className={styles.infoSubtitle}>
              Информация о навыке, которым можно поделиться или который можно освоить.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
