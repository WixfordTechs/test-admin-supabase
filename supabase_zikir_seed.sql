insert into public.zikir_categories
  (id, time_label, title, description, icon_key, recommend_from_hour, recommend_to_hour, sort_order)
values
('after_salah', 'POST-PRAYER REMEMBRANCE', 'After Salah', 'The guided sequence the Prophet ﷺ taught after each obligatory prayer.', 'after_salah', null, null, 1),
('morning', 'AFTER FAJR UNTIL SUNRISE', 'Morning Adhkar', 'Begin the day protected with these remembrances.', 'morning', 4, 11, 2),
('evening', 'AFTER ASR UNTIL MAGHRIB', 'Evening Adhkar', 'Close the day in peace and protection.', 'evening', 15, 19, 3),
('bedtime', 'BEFORE SLEEP', 'Bedtime', 'Prophetic remembrances to recite as you lie down to rest.', 'bedtime', 21, 4, 4),
('general', 'ANY TIME OF DAY', 'General Dhikr', 'Beloved words of remembrance for every moment.', 'general', null, null, 5);

insert into public.zikir_items
  (id, arabic, transliteration, meaning, target, source)
values
('subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah.', 33, 'Sahih Muslim 597'),
('alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is due to Allah.', 33, 'Sahih Muslim 597'),
('allahu_akbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is the Greatest.', 34, 'Sahih Muslim 597 (34 times per narration of Ka''b ibn ''Ujrah, Muslim 596)'),
('astaghfirullah', 'أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 'I seek the forgiveness of Allah.', 3, 'Sahih Muslim 591'),
('ayatul_kursi', 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ', 'Ayatul Kursi', 'Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence. Neither drowsiness overtakes Him nor sleep… He is the Most High, the Most Great.', 1, 'Al-Baqarah 2:255; an-Nasa''i, al-Kubra 9928'),
('sayyidul_istighfar', 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', 'Sayyidul Istighfar', 'O Allah, You are my Lord, there is no deity except You. You created me and I am Your servant… so forgive me, for none forgives sins except You.', 1, 'Sahih al-Bukhari 6306'),
('bismillahilladhi', 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ', 'Bismillahilladhi la yadurru…', 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.', 3, 'Sunan Abi Dawud 5088; Jami'' at-Tirmidhi 3388'),
('subhanallahi_wa_bihamdihi', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 'Glory be to Allah and praise be to Him.', 100, 'Sahih Muslim 2692'),
('antas_salam', 'اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', 'Allahumma antas-salam…', 'O Allah, You are Peace and from You is peace. Blessed are You, O Possessor of majesty and honour.', 1, 'Sahih Muslim 591'),
('tahlil_complete', 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', 'La ilaha illallahu wahdahu la sharika lah…', 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and His is the praise, and He is over all things competent.', 1, 'Sahih Muslim 597'),
('asbahna', 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', 'Asbahna wa asbahal-mulku lillah…', 'We have entered the morning and the dominion belongs to Allah. Praise is for Allah; none has the right to be worshipped but Allah alone.', 1, 'Sahih Muslim 2723'),
('allahumma_bika_asbahna', 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ', 'Allahumma bika asbahna…', 'O Allah, by You we enter the morning and by You we enter the evening, by You we live and by You we die, and to You is the resurrection.', 1, 'Jami'' at-Tirmidhi 3391'),
('raditu_billahi', 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا', 'Raditu billahi rabba…', 'I am pleased with Allah as my Lord, with Islam as my religion and with Muhammad ﷺ as my Prophet.', 3, 'Sunan Abi Dawud 5072'),
('amsayna', 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', 'Amsayna wa amsal-mulku lillah…', 'We have entered the evening and the dominion belongs to Allah. Praise is for Allah; none has the right to be worshipped but Allah alone.', 1, 'Sahih Muslim 2723'),
('allahumma_bika_amsayna', 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ', 'Allahumma bika amsayna…', 'O Allah, by You we enter the evening and by You we enter the morning, by You we live and by You we die, and to You is the final return.', 1, 'Jami'' at-Tirmidhi 3391'),
('audhu_bikalimatillah', 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', 'A''udhu bikalimatillahit-tammati…', 'I seek refuge in the perfect words of Allah from the evil of what He has created.', 3, 'Sahih Muslim 2709'),
('bismika_amutu', 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', 'Bismika Allahumma amutu wa ahya', 'In Your name, O Allah, I die and I live.', 1, 'Sahih al-Bukhari 6324'),
('bedtime_subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah.', 33, 'Sahih al-Bukhari 5362; Sahih Muslim 2727'),
('bedtime_alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is due to Allah.', 33, 'Sahih al-Bukhari 5362; Sahih Muslim 2727'),
('bedtime_allahu_akbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is the Greatest.', 34, 'Sahih al-Bukhari 5362; Sahih Muslim 2727'),
('subhanallahi_wa_bihamdihi_adheem', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'SubhanAllahi wa bihamdihi, SubhanAllahil-''Adheem', 'Glory be to Allah and praise be to Him; glory be to Allah, the Most Great.', 33, 'Sahih al-Bukhari 6406; Sahih Muslim 2694'),
('la_ilaha_illallah', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illallah', 'There is no deity worthy of worship except Allah.', 100, 'Jami'' at-Tirmidhi 3383 (hasan)'),
('la_hawla', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'La hawla wa la quwwata illa billah', 'There is no might nor power except with Allah.', 33, 'Sahih al-Bukhari 6384; Sahih Muslim 2704'),
('salawat', 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ', 'Allahumma salli ''ala Muhammad wa ''ala ali Muhammad', 'O Allah, send blessings upon Muhammad and the family of Muhammad.', 10, 'Sahih al-Bukhari 3370; Sahih Muslim 408');

insert into public.zikir_category_items (category_id, item_id, sort_order)
values
('after_salah', 'astaghfirullah', 1),
('after_salah', 'antas_salam', 2),
('after_salah', 'subhanallah', 3),
('after_salah', 'alhamdulillah', 4),
('after_salah', 'allahu_akbar', 5),
('after_salah', 'tahlil_complete', 6),
('after_salah', 'ayatul_kursi', 7),
('morning', 'ayatul_kursi', 1),
('morning', 'asbahna', 2),
('morning', 'allahumma_bika_asbahna', 3),
('morning', 'sayyidul_istighfar', 4),
('morning', 'bismillahilladhi', 5),
('morning', 'raditu_billahi', 6),
('morning', 'subhanallahi_wa_bihamdihi', 7),
('evening', 'ayatul_kursi', 1),
('evening', 'amsayna', 2),
('evening', 'allahumma_bika_amsayna', 3),
('evening', 'sayyidul_istighfar', 4),
('evening', 'bismillahilladhi', 5),
('evening', 'audhu_bikalimatillah', 6),
('evening', 'subhanallahi_wa_bihamdihi', 7),
('bedtime', 'bismika_amutu', 1),
('bedtime', 'bedtime_subhanallah', 2),
('bedtime', 'bedtime_alhamdulillah', 3),
('bedtime', 'bedtime_allahu_akbar', 4),
('general', 'subhanallahi_wa_bihamdihi_adheem', 1),
('general', 'la_ilaha_illallah', 2),
('general', 'la_hawla', 3),
('general', 'salawat', 4),
('general', 'astaghfirullah', 5),
('general', 'subhanallah', 6),
('general', 'alhamdulillah', 7),
('general', 'allahu_akbar', 8);

insert into public.zikir_quotes (text, source, sort_order)
values
('Keep your tongue moist with the remembrance of Allah.', 'Tirmidhi 3375', 1),
('Verily, in the remembrance of Allah do hearts find rest.', 'Ar-Ra''d 13:28', 2),
('Remember Me; I will remember you.', 'Al-Baqarah 2:152', 3),
('Two words light on the tongue, heavy on the scale: SubhanAllahi wa bihamdihi, SubhanAllahil-''Adheem.', 'Bukhari 6406', 4);
