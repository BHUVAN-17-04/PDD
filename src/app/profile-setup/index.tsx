import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Pressable, Image, SafeAreaView, ScrollView, KeyboardAvoidingView, Platform, useColorScheme, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing } from '../../constants/theme';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/InputField';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { t } from '../../translations/i18n';
import { locationService } from '../../services/locationService';
import { getCoordinatesForLocation } from '../../utils/locationCoordinates';
import { getPincodeForLocation, validatePincodeForState } from '../../utils/locationPincode';

import { ALL_INDIAN_STATES, ALL_INDIAN_DISTRICTS } from '../../constants/allLocations';

// Location selector seed datasets: All 35 States & Union Territories of India
const STATE_OPTIONS = ALL_INDIAN_STATES;

const DISTRICT_OPTIONS: Record<string, string[]> = ALL_INDIAN_DISTRICTS;

const MANDAL_OPTIONS: Record<string, string[]> = {
  // AP Districts
  Guntur: ['Kollipara', 'Tenali', 'Mangalagiri', 'Ponnur', 'Chebrole', 'Pedakakani', 'Tadikonda', 'Medikonduru'],
  Krishna: ['Gudivada', 'Machilipatnam', 'Pedana', 'Vuyyuru', 'Pamarru', 'Bantamilli', 'Movva', 'Gannavaram'],
  NTR: ['Vijayawada Urban', 'Vijayawada Rural', 'Ibrahimpatnam', 'Jaggayyapeta', 'Nandigama', 'Kanchikacherla', 'Mylavaram', 'G.Konduru'],
  Visakhapatnam: ['Anakapalle', 'Bheemunipatnam', 'Gajuwaka', 'Padmanabham', 'Pendurthi', 'Seethammadhara', 'Maharanipeta', 'Anandapuram'],
  Chittoor: ['Tirupati', 'Madanapalle', 'Palamaner', 'Nagari', 'Chittoor Urban', 'Chittoor Rural', 'Gangadhara Nellore', 'Puthalapattu'],
  Anantapur: ['Dharmavaram', 'Hindupur', 'Guntakal', 'Kadiri', 'Anantapur Urban', 'Anantapur Rural', 'Tadpatri', 'Uravakonda'],
  'Alluri Sitharama Raju': ['Paderu', 'Araku Valley', 'Chintapalle', 'Rampachodavaram', 'Maredumilli', 'Ananthagiri'],
  Anakapalli: ['Anakapalle', 'Yelamanchili', 'Chodavaram', 'Narsipatnam', 'Payakaraopeta', 'Kasimkota'],
  Annamayya: ['Rayachoti', 'Rajampet', 'Kodur', 'Madanapalle', 'Thamballapalle', 'Pileru'],
  Bapatla: ['Bapatla', 'Chirala', 'Repalle', 'Vemuru', 'Addanki', 'Parchur', 'Santhamaguluru'],
  'Dr. B.R. Ambedkar Konaseema': ['Amalapuram', 'Razole', 'Ramachandrapuram', 'Kothapeta', 'Mummidivaram', 'Ravulapalem'],
  Eluru: ['Eluru', 'Jangareddygudem', 'Nuzvid', 'Chintalapudi', 'Kaikaluru', 'Polavaram'],
  Kakinada: ['Kakinada Urban', 'Kakinada Rural', 'Pithapuram', 'Samalkot', 'Tuni', 'Peddapuram'],
  Kurnool: ['Kurnool', 'Adoni', 'Yemmiganur', 'Kodumur', 'Pathikonda', 'Alur', 'Mantralayam'],
  Nandyal: ['Nandyal', 'Allagadda', 'Banaganapalle', 'Dhone', 'Nandikotkur', 'Atmakur', 'Srisailam'],
  Palnadu: ['Narasaraopet', 'Piduguralla', 'Sattenapalle', 'Vinukonda', 'Chilakaluripet', 'Macherla', 'Gurazala'],
  'Parvathipuram Manyam': ['Parvathipuram', 'Salur', 'Palakonda', 'Kurupam', 'Seethanagaram', 'Komarada'],
  Prakasam: ['Ongole', 'Kandukur', 'Markapur', 'Giddalur', 'Yerragondapalem', 'Kanigiri'],
  'Sri Potti Sriramulu Nellore': ['Nellore Urban', 'Nellore Rural', 'Kavali', 'Atmakur', 'Gudur', 'Venkatagiri'],
  'Sri Sathya Sai': ['Puttaparthi', 'Dharmavaram', 'Kadiri', 'Hindupur', 'Penukonda', 'Bukkapatnam'],
  Srikakulam: ['Srikakulam', 'Amadalavalasa', 'Tekkali', 'Palasa', 'Narasannapeta', 'Ichchapuram'],
  Tirupati: ['Tirupati Urban', 'Tirupati Rural', 'Chandragiri', 'Srikalahasti', 'Gudur', 'Venkatagiri'],
  'West Godavari': ['Bhimavaram', 'Narasapuram', 'Tadepalligudem', 'Tanuku', 'Palakollu', 'Achanta'],
  'YSR Kadapa': ['Kadapa', 'Proddatur', 'Pulivendula', 'Rayachoti', 'Jammalamadugu', 'Badvel'],
  Vizianagaram: ['Vizianagaram', 'Bobbili', 'Cheepurupalli', 'Gajapathinagaram', 'Salur', 'Nellimarla'],

  // TS Districts
  Hyderabad: ['Secunderabad', 'Charminar', 'Khairatabad', 'Ameerpet', 'Asif Nagar', 'Bahadurpura', 'Bandlaguda', 'Golconda', 'Himayatnagar', 'Musheerabad', 'Nampally', 'Saidabad', 'Shaikpet'],
  Rangareddy: ['Rajendranagar', 'Serilingampally', 'Chevella', 'Ibrahimpatnam', 'Hayathnagar', 'Maheshwaram', 'Saroornagar', 'Shadnagar'],
  Warangal: ['Warangal Urban', 'Narsampet', 'Chennaraopet', 'Duggondi', 'Khanapur', 'Nekkonda', 'Parvathagiri', 'Sangem'],
  Hanamkonda: ['Hanamkonda', 'Kazipet', 'Hasanparthy', 'Kamalapur', 'Bheemadevarapally', 'Elkaturthy', 'Velair'],
  Nizamabad: ['Bodhan', 'Armoor', 'Balkonda', 'Kamareddy', 'Dichpally', 'Makloor', 'Nizamabad North', 'Nizamabad South'],
  Khammam: ['Kothagudem', 'Palwancha', 'Sathupally', 'Wyra', 'Khammam Urban', 'Khammam Rural', 'Kusumanchi', 'Mudigonda'],
  'Medchal-Malkajgiri': ['Malkajgiri', 'Kukatpally', 'Quthbullapur', 'Uppal', 'Medchal', 'Alwal', 'Kapra', 'Balanagar'],
  Nalgonda: ['Nalgonda', 'Miryalaguda', 'Devarakonda', 'Nakrekal', 'Nagarjuna Sagar', 'Narketpally', 'Munugode'],

  // TN Districts
  Chennai: ['T. Nagar', 'Adyar', 'Velachery', 'Anna Nagar', 'Mylapore', 'Egmore', 'Royapettah', 'Guindy', 'Ambattur', 'Perambur', 'Aminjikarai', 'Mambalam', 'Tondiarpet', 'Sholinganallur'],
  Coimbatore: ['Coimbatore North', 'Coimbatore South', 'Pollachi', 'Mettupalayam', 'Sulur', 'Annur', 'Valparai', 'Perur', 'Anaimalai', 'Kinathukadavu'],
  Madurai: ['Madurai North', 'Madurai South', 'Melur', 'Vadipatti', 'Thiruparankundram', 'Usilampatti', 'Tirumangalam', 'Peraiyur', 'Kalligudi'],
  Salem: ['Salem South', 'Salem North', 'Salem West', 'Attur', 'Omalur', 'Mettur', 'Sankari', 'Yercaud', 'Valapady', 'Gangavalli'],
  Tiruchirappalli: ['Srirangam', 'Lalgudi', 'Thottiyam', 'Manapparai', 'Trichy East', 'Trichy West', 'Musiri', 'Thuraiyur', 'Marungapuri'],
  Chengalpattu: ['Chengalpattu', 'Tambaram', 'Pallavaram', 'Vandalur', 'Maduranthakam', 'Cheyyur', 'Tiruporur'],
  Cuddalore: ['Cuddalore', 'Chidambaram', 'Panruti', 'Vriddhachalam', 'Tittakudi', 'Kattumannarkoil', 'Kurinjipadi'],
  Dharmapuri: ['Dharmapuri', 'Harur', 'Palacode', 'Pennagaram', 'Pappireddipatti', 'Karimangalam'],
  Dindigul: ['Dindigul East', 'Dindigul West', 'Palani', 'Kodaikanal', 'Oddanchatram', 'Natham', 'Nilakottai'],
  Erode: ['Erode', 'Perundurai', 'Gobichettipalayam', 'Sathyamangalam', 'Bhavani', 'Modakurichi', 'Thalavadi'],
  Kanchipuram: ['Kanchipuram', 'Sriperumbudur', 'Uthiramerur', 'Walajabad'],
  Kanyakumari: ['Agastheeswaram (Nagercoil)', 'Thovalai', 'Kalkulam', 'Vilavancode', 'Thiruvattar', 'Killiyoor'],
  Karur: ['Karur', 'Aravakurichi', 'Kulithalai', 'Krishnarayapuram', 'Manmangalam', 'Kadavur'],
  Krishnagiri: ['Krishnagiri', 'Hosur', 'Denkanikottai', 'Pochampalli', 'Uthangarai', 'Bargur', 'Shoolagiri'],
  Mayiladuthurai: ['Mayiladuthurai', 'Sirkazhi', 'Tharangambadi', 'Kuthalam'],
  Nagapattinam: ['Nagapattinam', 'Kilvelur', 'Vedaranyam', 'Thirukkuvalai'],
  Namakkal: ['Namakkal', 'Rasipuram', 'Tiruchengode', 'Paramathi Velur', 'Kolli Hills', 'Senthamangalam'],
  Nilgiris: ['Udhagamandalam (Ooty)', 'Coonoor', 'Kotagiri', 'Gudalur', 'Pandalur', 'Kundah'],
  Perambalur: ['Perambalur', 'Kunnam', 'Veppanthattai', 'Alathur'],
  Pudukkottai: ['Pudukkottai', 'Alangudi', 'Aranthangi', 'Avudaiyarkoil', 'Gandarvakkottai', 'Illuppur', 'Kulathur'],
  Ramanathapuram: ['Ramanathapuram', 'Paramakudi', 'Rameswaram', 'Tiruvadanai', 'Mudukulathur', 'Kadaladi'],
  Ranipet: ['Ranipet', 'Walajah', 'Arcot', 'Arakkonam', 'Nemili', 'Sholinghur'],
  Sivaganga: ['Sivaganga', 'Karaikudi', 'Devakottai', 'Manamadurai', 'Ilayangudi', 'Kalaiyarkoil'],
  Tenkasi: ['Tenkasi', 'Kadayanallur', 'Sankarankovil', 'Sivagiri', 'Shenkottai', 'Alangulam'],
  Thanjavur: ['Thanjavur', 'Kumbakonam', 'Pattukkottai', 'Papanasam', 'Orathanadu', 'Thiruvaiyaru'],
  Theni: ['Theni', 'Periyakulam', 'Uthamapalayam', 'Bodinayakanur', 'Andipatti'],
  Thoothukudi: ['Thoothukudi', 'Tiruchendur', 'Kovilpatti', 'Ettayapuram', 'Vilathikulam', 'Srivaikuntam'],
  Tirunelveli: ['Tirunelveli', 'Palayamkottai', 'Ambasamudram', 'Nanguneri', 'Radhapuram', 'Cheranmahadevi'],
  Tirupathur: ['Tirupathur', 'Vaniyambadi', 'Ambur', 'Natrampalli'],
  Tiruppur: ['Tiruppur North', 'Tiruppur South', 'Avinashi', 'Dharapuram', 'Kangeyam', 'Udumalaipettai', 'Palladam'],
  Tiruvallur: ['Tiruvallur', 'Avadi', 'Ponneri', 'Gummidipoondi', 'Poonamallee', 'Tiruttani'],
  Tiruvannamalai: ['Tiruvannamalai', 'Arani', 'Cheyyar', 'Polur', 'Chengam', 'Vandavasi'],
  Tiruvarur: ['Tiruvarur', 'Mannargudi', 'Thiruthuraipoondi', 'Nannilam', 'Kudavasal', 'Valangaiman'],
  Vellore: ['Vellore', 'Katpadi', 'Gudiyatham', 'Anaicut', 'Pernambut'],
  Viluppuram: ['Viluppuram', 'Tindivanam', 'Gingee', 'Vanur', 'Vikravandi'],
  Virudhunagar: ['Virudhunagar', 'Sivakasi', 'Rajapalayam', 'Aruppukottai', 'Sattur', 'Srivilliputhur'],
  Kallakurichi: ['Kallakurichi', 'Sankarapuram', 'Tirukoilur', 'Ulundurpet', 'Chinnasalem'],

  // KA Districts
  'Bengaluru Urban': ['Bengaluru North', 'Bengaluru South', 'Bengaluru East', 'Anekal', 'Yelahanka', 'Kengeri'],
  Mysuru: ['Mysuru Urban', 'Mysuru Rural', 'Nanjangud', 'Hunsur', 'T. Narasipura', 'K.R. Nagar'],
  'Dakshina Kannada (Mangaluru)': ['Mangaluru', 'Bantwal', 'Puttur', 'Belthangady', 'Sullia', 'Moodabidri'],

  // MH Districts
  'Mumbai City': ['Colaba', 'Dadar', 'Malabar Hill', 'Byculla', 'Fort', 'Girgaon'],
  'Mumbai Suburban': ['Andheri', 'Borivali', 'Kurla', 'Bandra', 'Chembur', 'Ghatkopar'],
  Pune: ['Haveli', 'Pune City', 'Khed', 'Baramati', 'Shirur', 'Maval', 'Junnar'],

  // DL Districts
  'New Delhi': ['Connaught Place', 'Chanakyapuri', 'Vasant Vihar', 'Parliament Street'],
  'Central Delhi': ['Kotwali', 'Civil Lines', 'Karol Bagh', 'Pahar Ganj'],
  'South Delhi': ['Saket', 'Hauz Khas', 'Mehrauli', 'Kalkaji'],
  'North Delhi': ['Sadar Bazaar', 'Kotwali', 'Civil Lines'],
  'East Delhi': ['Preet Vihar', 'Mayur Vihar', 'Shahdara'],

  // UP Districts
  Lucknow: ['Lucknow Sadar', 'Bakshi Ka Talab', 'Mohanlalganj', 'Malihabad', 'Sarojininagar'],
  'Kanpur Nagar': ['Kanpur Sadar', 'Bilhaur', 'Ghatampur', 'Narwal'],
  Varanasi: ['Varanasi Sadar', 'Pindra', 'Rajatalab'],
  Agra: ['Agra Sadar', 'Kirao', 'Fatehabad', 'Bah', 'Kheragarh'],
  Prayagraj: ['Prayagraj Sadar', 'Phulpur', 'Handia', 'Karchhana', 'Bara', 'Meja'],
  Ghaziabad: ['Ghaziabad Sadar', 'Loni', 'Modinagar'],
  'Gautam Buddha Nagar (Noida)': ['Noida Sadar', 'Dadri', 'Jewar'],

  // GJ Districts
  Ahmedabad: ['Ahmedabad City', 'Daskroi', 'Sanand', 'Bavla', 'Dholka', 'Viramgam'],
  Surat: ['Surat City', 'Choryasi', 'Olpad', 'Kamrej', 'Bardoli'],
  Vadodara: ['Vadodara City', 'Vadodara Rural', 'Dabhoi', 'Padra', 'Karjan'],
  Rajkot: ['Rajkot East', 'Rajkot West', 'Gondal', 'Jetpur', 'Morbi'],

  // WB Districts
  Kolkata: ['Kolkata North', 'Kolkata South', 'Kolkata Central', 'Alipore', 'Jadavpur', 'Behala'],
  'North 24 Parganas': ['Barasat', 'Barrackpore', 'Bidhannagar', 'Basirhat', 'Bongaon'],
  Howrah: ['Howrah Sadar', 'Bally', 'Uluberia', 'Amta'],

  // BR Districts
  Patna: ['Patna Sadar', 'Danapur', 'Phulwari Sharif', 'Barh', 'Masaurhi', 'Pali Ganj'],
  Gaya: ['Gaya Sadar', 'Bodhgaya', 'Tekari', 'Sherghati'],
  Bhagalpur: ['Bhagalpur Sadar', 'Nathnagar', 'Sultanganj', 'Kahlgaon'],

  // RJ Districts
  Jaipur: ['Jaipur Sadar', 'Sanganer', 'Amber', 'Chamu', 'Kotputli'],
  Jodhpur: ['Jodhpur Sadar', 'Luni', 'Bilara', 'Osian', 'Phalodi'],
  Udaipur: ['Udaipur City', 'Girwa', 'Mavli', 'Salumbar', 'Vallabhnagar'],

  // MP Districts
  Bhopal: ['Bhopal Huzur', 'Berasia', 'Kolar'],
  Indore: ['Indore Sadar', 'Mhow', 'Depalpur', 'Sanwer'],
  Gwalior: ['Gwalior City', 'Morar', 'Dabra', 'Bhantarwar'],

  // PB & HR Districts
  Amritsar: ['Amritsar I', 'Amritsar II', 'Ajnala', 'Baba Bakala', 'Majitha'],
  Ludhiana: ['Ludhiana East', 'Ludhiana West', 'Jagraon', 'Khanna', 'Payal'],
  Gurugram: ['Gurugram Sadar', 'Badshahpur', 'Pataudi', 'Manesar', 'Sohna'],
  Faridabad: ['Faridabad Sadar', 'Ballabgarh', 'Badkhal'],

  // OD & CG & JH Districts
  'Bhubaneswar (Khurda)': ['Bhubaneswar Sadar', 'Jatni', 'Khordha', 'Banapur'],
  Raipur: ['Raipur Sadar', 'Abhanpur', 'Arang', 'Tilda'],
  Ranchi: ['Ranchi Sadar', 'Kanke', 'Hatika', 'Namkum', 'Ormanjhi'],

  // KL Districts
  Thiruvananthapuram: ['Thiruvananthapuram Sadar', 'Neyyattinkara', 'Nedumangad', 'Chirayinkeezhu'],
  'Ernakulam (Kochi)': ['Kochi', 'Kanayannur', 'Aluva', 'Paravur', 'Kothamangalam'],
};

const VILLAGE_OPTIONS: Record<string, string[]> = {
  // AP Mandals
  Kollipara: ['Kollipara', 'Munnangi', 'Tumuluru', 'Pidaparru', 'Bomvanipalem', 'Koppuravuru'],
  Tenali: ['Tenali', 'Angalakuduru', 'Pinapadu', 'Kopalle', 'Nandivelugu', 'Burripalem'],
  Mangalagiri: ['Mangalagiri', 'Atmakur', 'Nowlur', 'Nidamarru', 'Kuragallu', 'Kaza'],
  Ponnur: ['Ponnur', 'Nidubrolu', 'Mulukuduru', 'Subbiahthota', 'Duggirala', 'Machavaram'],
  Bapatla: ['Bapatla', 'Karlapalem', 'Stuvartpuram', 'Pundla', 'Appikatla', 'Cheruvu'],
  Chebrole: ['Chebrole', 'Vejendla', 'Vadlamudi', 'Pathareddipalem', 'Gundavaram', 'Narakoduru', 'Skewbridge'],
  Pedakakani: ['Pedakakani', 'Namburu', 'Takkelapadu', 'Agatavarappadu', 'Uppalapadu', 'Venigalla'],
  Tadikonda: ['Tadikonda', 'Lam', 'Kanetheru', 'Ponnekallu', 'Damarapalli', 'Nimmagadda', 'Ravenipadu'],
  Medikonduru: ['Korrapadu', 'Medikonduru', 'Perecherla', 'Siripuram', 'Visadala', 'Dokiparru', 'Paladugu', 'Varagani', 'Mandapadu', 'Potlapadu', 'Kondakavuru', 'Kanaparthi'],
  Narasaraopet: ['Narasaraopet', 'Jonnalagadda', 'Kesanupalli', 'Lingamguntla', 'Pamidipadu', 'Ellamanda'],
  Piduguralla: ['Piduguralla', 'Brahmanapalle', 'Guttikonda', 'Janapadu', 'Karalapadu', 'Pillutla'],
  Sattenapalle: ['Sattenapalle', 'Dhulipalla', 'Kantenavaripalem', 'Gudipudi', 'Bhattiprolu', 'Abburu'],
  Vinukonda: ['Vinukonda', 'Brahmanapalle', 'Duggimpudi', 'Enugupalem', 'Kothapalem', 'Nayudupalayam'],
  Chilakaluripet: ['Chilakaluripet', 'Boppudi', 'Gotipadu', 'Kavuru', 'Manukondavaripalem', 'Pasumarru'],
  Macherla: ['Macherla', 'Nagulavaram', 'Mutukuru', 'Kambhampadu', 'Pasuvemula', 'Rayavaram'],
  Gurazala: ['Gurazala', 'Cherukupalle', 'Daida', 'Jangameswarapuram', 'Madugula', 'Pulipadu'],

  Gudivada: ['Gudivada', 'Lingavaram', 'Chowtapalli', 'Mandavalli', 'Billapadu', 'Pedaparupudi'],
  Machilipatnam: ['Machilipatnam', 'Chilakalapudi', 'Pothepalli', 'Tarakaturu', 'Sultanagaram', 'Polavaram'],
  Pedana: ['Pedana', 'Kavutaram', 'Gurivindapalli', 'Nandigama', 'Balliparru', 'Jinjeru'],
  Vuyyuru: ['Vuyyuru', 'Katuru', 'Mantada', 'Pedapulipaka', 'Mudunuru', 'Akunuru'],

  'Vijayawada Urban': ['Vijayawada', 'Gunadala', 'Patamata', 'Satyanarayanapuram', 'Moghalrajpuram', 'Labbipet'],
  'Vijayawada Rural': ['Enikepadu', 'Nidamanuru', 'Prasadampadu', 'Kesarapalli', 'Gollapudi', 'Ramavarappadu'],
  Ibrahimpatnam: ['Ibrahimpatnam', 'Trilochanapuram', 'Zedduru', 'Kondapalli', 'Tummalapalem', 'Guntupalli'],
  Jaggayyapeta: ['Jaggayyapeta', 'Chillakallu', 'Vedadri', 'Muktyala', 'Ananthavaram', 'Gani Atkuru'],

  Anakapalle: ['Anakapalle', 'Kasimkota', 'Munagapaka', 'Rebaka', 'Gavarapalem', 'Koduru'],
  Bheemunipatnam: ['Bheemili', 'Tagarapuvalasa', 'Narakava', 'Chepaluppada', 'Kapuluppada', 'Nervada'],
  Gajuwaka: ['Gajuwaka', 'Agnampudi', 'Vadlapudi', 'Kurmannapalem', 'Duvvada', 'Kanithi'],
  Padmanabham: ['Padmanabham', 'Korada', 'Ananthavaram', 'Kovvada', 'Pandrangi', 'Boni'],

  Tirupati: ['Tirupati', 'Chandragiri', 'Renigunta', 'Tiruchanur', 'Karakambadi', 'Mangalam'],
  Madanapalle: ['Madanapalle', 'Neerugutti', 'Basinikonda', 'Punganoor', 'Ankasandra', 'Kothavaripalle'],
  Palamaner: ['Palamaner', 'Gagillapur', 'Baireddipalli', 'Pengarru', 'Pengaragunta', 'Jagamarla'],
  Nagari: ['Nagari', 'Ekambarakuppam', 'Bugga', 'Melapattu', 'Kaverirajapuram', 'Vadamalapeta'],

  Dharmavaram: ['Dharmavaram', 'Gotkur', 'Kunuthuru', 'Tadimarri', 'Subbaraopeta', 'Chigicherla'],
  Hindupur: ['Hindupur', 'Kirikera', 'Santhebidanur', 'Chauluru', 'Manepalli', 'Kotipi'],
  Guntakal: ['Guntakal', 'Kasapuram', 'Nettikanti', 'Yerratuntla', 'Timmanacherla', 'Nakkanadoddi'],
  Kadiri: ['Kadiri', 'Kutagulla', 'Muddalapuram', 'Patnam', 'Motarchintalapalle', 'Alampur'],

  Ongole: ['Ongole', 'Cheruvukommupalem', 'Karavadi', 'Mukthinuthalapadu', 'Pelluru', 'Tanguturu'],
  Kurnool: ['Kurnool', 'Joharapuram', 'Kallur', 'Nandikotkur Road', 'Tandrapadu', 'Ulchala'],
  Adoni: ['Adoni', 'Arekal', 'Basapuram', 'Isvi', 'Kadithota', 'Matamari', 'Pandavagallu'],
  Nandyal: ['Nandyal', 'Ayyalur', 'Kanala', 'Munagala', 'Nerawada', 'Panyam', 'Udumalpuram'],
  Amalapuram: ['Amalapuram', 'Bandarulanka', 'Indupalle', 'Janupalle', 'Nallamilli', 'Peruru'],
  Bhimavaram: ['Bhimavaram', 'Bearspet', 'Chinamiram', 'Komradi', 'Rayalam', 'Yenamadurru'],
  Proddatur: ['Proddatur', 'Bollavaram', 'Dorasanipalle', 'Kamanur', 'Milkipuram', 'Rameswaram'],
  Pulivendula: ['Pulivendula', 'Ahobilapuram', 'Brahmanapalle', 'Chimmapenti', 'Peddarangapuram'],

  // TS Mandals
  Secunderabad: ['Secunderabad Main', 'Marredpally', 'Trimulgherry', 'Bolarum', 'Padmarao Nagar', 'Sitaphalmandi'],
  Charminar: ['Charminar Fort', 'High Court Colony', 'Moghalpura', 'Shah Ali Banda', 'Ghansi Bazaar', 'Pattar Gatti'],
  Khairatabad: ['Khairatabad', 'Somajiguda', 'Panjagutta', 'Banjara Hills', 'Jubilee Hills', 'Lakdikapul'],
  Ameerpet: ['Ameerpet', 'SR Nagar', 'Sanjeeva Reddy Nagar', 'Balkampet', 'Nature Cure Hospital', 'Yellareddyguda'],
  Rajendranagar: ['Rajendranagar', 'Attapur', 'Budwel', 'Gagillapur', 'Hyderguda', 'Bandlaguda Jagir'],
  Serilingampally: ['Gachibowli', 'Madhapur', 'Kondapur', 'Miyapur', 'Hafeezpet', 'Chanda Nagar'],
  Hanamkonda: ['Hanamkonda', 'Kazipet', 'Hasanparthy', 'Kamalapur', 'Subedari', 'Naimnagar'],
  Kothagudem: ['Kothagudem', 'Palwancha', 'Suvaranapuram', 'Lakshettipet', 'Babu Camp', 'Rudrampur'],

  // TN Mandals
  'T. Nagar': ['T. Nagar Central', 'Pondy Bazaar', 'Kodambakkam', 'Mambalam', 'West Mambalam', 'Ashok Nagar'],
  Adyar: ['Adyar Circle', 'Besant Nagar', 'Thiruvanmiyur', 'Kotturpuram', 'Kasturba Nagar', 'Gandhi Nagar'],
  Velachery: ['Velachery East', 'Taramani', 'Perungudi', 'Madipakkam', 'Dhandeeswaram', 'Vijaya Nagar'],
  'Madurai North': ['Goripalayam', 'Tallakulam', 'Sellur', 'Anaiyur', 'Koodal Nagar', 'Anna Nagar'],
  'Coimbatore North': ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Ganapathy', 'Saibaba Colony', 'Saravanampatti'],

  // Kanchipuram Mandals & Villages
  Kanchipuram: ['Thandalam', 'Kanchipuram Town', 'Sevilimedu', 'Nathapettai', 'Orikkai', 'Damal', 'Tenneri', 'Parandur', 'Sirukaveripakkam', 'Chinna Kanchipuram'],
  Sriperumbudur: ['Thandalam', 'Sriperumbudur', 'Sunguvarchatram', 'Irungattukottai', 'Mambakkam', 'Oragadam', 'Pondur', 'Araneri', 'Vallam'],
  Uthiramerur: ['Uthiramerur', 'Kaliyampoondi', 'Salavakkam', 'Manampathy', 'Neyyadupakkam', 'Kavampair', 'Ravathanallur'],
  Walajabad: ['Walajabad', 'Ayyampettai', 'Thenneri', 'Parandur', 'Villivalam', 'Erivoy', 'Nathanallur'],
  Kundrathur: ['Thandalam', 'Kundrathur', 'Kovur', 'Mangadu', 'Gerugambakkam', 'Somangalam', 'Padappai', 'Kolapakkam'],

  // KA Mandals
  'Bengaluru North': ['Hebbal', 'Yelahanka', 'Malleshwaram', 'RT Nagar', 'Jalahalli', 'Yeshwanthpur'],
  'Bengaluru South': ['Jayanagar', 'JP Nagar', 'Banashankari', 'BTM Layout', 'Padmanabhanagar', 'Basavanagudi'],
  'Bengaluru East': ['Indiranagar', 'Whitefield', 'Marathahalli', 'KR Puram', 'HSR Layout', 'Bellandur'],
  Mysuru: ['Devaraja', 'Chamaraja', 'Narasimharaja', 'Gokulam', 'Kuvempunagar', 'Vijayanagar'],

  // MH Mandals
  'Mumbai City': ['Colaba', 'Dadar', 'Malabar Hill', 'Byculla', 'Fort', 'Girgaon', 'Marine Lines', 'Worli'],
  Andheri: ['Andheri East', 'Andheri West', 'Juhu', 'Versova', 'Marol', 'Chakala', 'Lokhandwala'],
  Borivali: ['Borivali East', 'Borivali West', 'Dahisar', 'IC Colony', 'Gorai', 'Magathane'],
  Pune: ['Shivajinagar', 'Kothrud', 'Aundh', 'Viman Nagar', 'Hinjewadi', 'Koregaon Park', 'Hadapsar', 'Baner'],

  // DL Mandals
  'Connaught Place': ['CP Inner Circle', 'CP Outer Circle', 'Janpath', 'Barakhamba Road', 'KG Marg'],
  'Karol Bagh': ['Karol Bagh Central', 'Rajendra Nagar', 'Patel Nagar', 'Dev Nagar', 'Pusa Road'],
  Lucknow: ['Hazratganj', 'Gomti Nagar', 'Aliganj', 'Indira Nagar', 'Charbagh', 'Mahanagar'],
};

export default function ProfileSetupScreen() {
  const { user, profile, updateProfile, language } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  // Form states
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [profilePhoto, setProfilePhoto] = useState(profile?.profile_photo_url || '');
  const [addressLine, setAddressLine] = useState(profile?.address_line || '');
  const [selectedState, setSelectedState] = useState(profile?.state || 'Andhra Pradesh');
  const [selectedDistrict, setSelectedDistrict] = useState(profile?.district || 'Guntur');
  const [selectedMandal, setSelectedMandal] = useState(profile?.mandal || 'Kollipara');
  const [selectedVillage, setSelectedVillage] = useState(profile?.village || 'Kollipara');
  const [customVillage, setCustomVillage] = useState('');
  const [pincode, setPincode] = useState(profile?.pincode || '522304');
  const [email, setEmail] = useState(profile?.email || '');
  const [preferredLanguage, setPreferredLanguage] = useState(profile?.preferred_language || language);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Search/Dropdown overlay toggles
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Dynamic Lists loaded from locationService (database with hardcoded fallback)
  const [dynamicStates, setDynamicStates] = useState<string[]>(STATE_OPTIONS);
  const [dynamicDistricts, setDynamicDistricts] = useState<string[]>([]);
  const [dynamicMandals, setDynamicMandals] = useState<string[]>([]);
  const [dynamicVillages, setDynamicVillages] = useState<string[]>([]);

  useEffect(() => {
    locationService.getStates().then((res) => {
      if (res && res.length > 0) setDynamicStates(res);
    });
  }, []);

  useEffect(() => {
    if (selectedState) {
      locationService.getDistricts(selectedState).then((res) => {
        if (res && res.length > 0) {
          setDynamicDistricts(res);
        } else {
          setDynamicDistricts(getDistrictsForState(selectedState));
        }
      });
    }
  }, [selectedState]);

  useEffect(() => {
    if (selectedState && selectedDistrict) {
      locationService.getMandals(selectedState, selectedDistrict).then((res) => {
        if (res && res.length > 0) {
          setDynamicMandals(res);
        } else {
          setDynamicMandals(getMandalsForDistrict(selectedDistrict));
        }
      });
    }
  }, [selectedState, selectedDistrict]);

  useEffect(() => {
    const cleanPin = pincode.replace(/\D/g, '').trim();
    if (cleanPin.length === 6) {
      locationService.getVillagesByPincode(cleanPin, selectedState, selectedDistrict).then((res) => {
        if (res.villages && res.villages.length > 0) {
          const list = res.villages.includes('Other / Add Custom Village')
            ? res.villages
            : [...res.villages, 'Other / Add Custom Village'];
          setDynamicVillages(list);
          if (res.mandal) {
            setSelectedMandal(res.mandal);
          }
        }
      });
    } else if (selectedState && selectedDistrict && selectedMandal) {
      locationService.getVillages(selectedState, selectedDistrict, selectedMandal).then((res) => {
        const raw = res && res.length > 0 ? res : getVillagesForMandal(selectedMandal);
        const list = raw.includes('Other / Add Custom Village') ? raw : [...raw, 'Other / Add Custom Village'];
        setDynamicVillages(list);
      });
    }
  }, [pincode, selectedState, selectedDistrict, selectedMandal]);


  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert(t('common.cameraPermission'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      setProfilePhoto(result.assets[0].uri);
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!fullName.trim()) newErrors.fullName = t('common.required');
    if (!addressLine.trim()) newErrors.addressLine = t('common.required');
    if (selectedVillage.includes('Other') && !customVillage.trim()) {
      newErrors.customVillage = 'Please enter your custom village name';
    }
    const pinCheck = validatePincodeForState(pincode, selectedState);
    if (!pinCheck.isValid) {
      newErrors.pincode = pinCheck.error || 'Valid 6-digit Pincode is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProfile = async () => {
    if (!validate()) return;
    setLoading(true);

    try {
      const effectiveVillage = selectedVillage.includes('Other') ? customVillage.trim() : selectedVillage;

      const coords = getCoordinatesForLocation(effectiveVillage, selectedMandal, selectedDistrict, selectedState);
      const updatedProfile = {
        id: user?.id || profile?.id || '',
        full_name: fullName,
        email: email || profile?.email || '',
        profile_photo_url: profilePhoto,
        address_line: addressLine,
        state: selectedState,
        district: selectedDistrict,
        mandal: selectedMandal,
        village: effectiveVillage,
        pincode: pincode,
        latitude: coords.latitude,
        longitude: coords.longitude,
        preferred_language: preferredLanguage,
      };

      const res = await updateProfile(updatedProfile);
      if (res.success) {
        router.replace('/(tabs)/home');
      } else {
        alert(res.error || 'Failed to save profile. Please try again.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const getDistrictsForState = (st: string): string[] => {
    if (DISTRICT_OPTIONS[st]) return DISTRICT_OPTIONS[st];
    return [`${st} Central`, `${st} North`, `${st} South`, `${st} East`, `${st} West`];
  };

  const getMandalsForDistrict = (dist: string): string[] => {
    if (MANDAL_OPTIONS[dist]) return MANDAL_OPTIONS[dist];
    const cleanDist = dist.replace(/\s*\(.*?\)\s*/g, '').trim();
    return [
      `${cleanDist} Sadar Mandal`,
      `${cleanDist} Urban Tehsil`,
      `${cleanDist} Rural Mandal`,
      `${cleanDist} North Division`,
      `${cleanDist} South Division`,
      `${cleanDist} East Mandal`,
      `${cleanDist} West Mandal`,
      `${cleanDist} Central Taluk`
    ];
  };

  const getVillagesForMandal = (mand: string): string[] => {
    const raw = VILLAGE_OPTIONS[mand] || [
      `${mand.replace(/\s*\(.*?\)\s*/g, '').trim()} Main Village`,
      `${mand.replace(/\s*\(.*?\)\s*/g, '').trim()} Gram Panchayat`,
      `${mand.replace(/\s*\(.*?\)\s*/g, '').trim()} North Ward`,
      `${mand.replace(/\s*\(.*?\)\s*/g, '').trim()} South Ward`,
      `${mand.replace(/\s*\(.*?\)\s*/g, '').trim()} East Colony`,
      `${mand.replace(/\s*\(.*?\)\s*/g, '').trim()} West Colony`
    ];
    return raw.includes('Other / Add Custom Village') ? raw : [...raw, 'Other / Add Custom Village'];
  };

  // Real-time search & custom entry state
  const [searchText, setSearchText] = useState<Record<string, string>>({});

  const renderDropdown = (type: 'state' | 'district' | 'mandal' | 'village', title: string, current: string, options: string[]) => {
    const isOpen = activeDropdown === type;
    const query = (searchText[type] || '').trim().toLowerCase();
    
    let filtered = options.filter(o => o.toLowerCase().includes(query));
    
    const customQuery = (searchText[type] || '').trim();
    if (customQuery && !options.some(o => o.toLowerCase() === customQuery.toLowerCase())) {
      filtered = [`➕ Use Custom "${customQuery}"`, ...filtered];
    }

    const selectOption = (opt: string) => {
      const actualValue = opt.startsWith('➕ Use Custom "') ? opt.replace(/^➕ Use Custom "(.*)"$/, '$1') : opt;
      let nextState = selectedState;
      let nextDist = selectedDistrict;
      let nextMandal = selectedMandal;
      let nextVillage = selectedVillage;

      if (type === 'state') {
        nextState = actualValue;
        setSelectedState(actualValue);
        const dists = getDistrictsForState(actualValue);
        nextDist = dists[0] || '';
        setSelectedDistrict(nextDist);
        const mandals = getMandalsForDistrict(nextDist);
        nextMandal = mandals[0] || '';
        setSelectedMandal(nextMandal);
        const vils = getVillagesForMandal(nextMandal);
        nextVillage = vils[0] || '';
        setSelectedVillage(nextVillage);
      } else if (type === 'district') {
        nextDist = actualValue;
        setSelectedDistrict(actualValue);
        const mandals = getMandalsForDistrict(actualValue);
        nextMandal = mandals[0] || '';
        setSelectedMandal(nextMandal);
        const vils = getVillagesForMandal(nextMandal);
        nextVillage = vils[0] || '';
        setSelectedVillage(nextVillage);
      } else if (type === 'mandal') {
        nextMandal = actualValue;
        setSelectedMandal(actualValue);
        const vils = getVillagesForMandal(actualValue);
        nextVillage = vils[0] || '';
        setSelectedVillage(nextVillage);
      } else if (type === 'village') {
        nextVillage = actualValue;
        setSelectedVillage(actualValue);
      }

      // Auto update 6-digit Pincode matching the selected location
      const autoPincode = getPincodeForLocation(nextVillage, nextMandal, nextDist, nextState);
      setPincode(autoPincode);

      setSearchText({ ...searchText, [type]: '' });
      setActiveDropdown(null);
    };

    return (
      <View style={styles.dropdownContainer}>
        <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>{title}</Text>
        <Pressable
          onPress={() => setActiveDropdown(isOpen ? null : type)}
          style={[styles.dropdownTrigger, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{current}</Text>
          <Ionicons name={isOpen ? "chevron-up" : "chevron-down"} size={18} color={colors.textSecondary} />
        </Pressable>
        {isOpen && (
          <View style={[styles.dropdownList, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={{ padding: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <TextInput
                value={searchText[type] || ''}
                onChangeText={(val: string) => setSearchText({ ...searchText, [type]: val })}
                placeholder={`🔍 Search or type custom ${title}...`}
                placeholderTextColor={colors.textSecondary}
                style={{
                  backgroundColor: colors.background,
                  color: colors.text,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 6,
                  fontSize: 14,
                }}
              />
            </View>
            <ScrollView
              style={{ maxHeight: 180 }}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled">
              {filtered.map((opt) => (
                <Pressable
                  key={opt}
                  onPress={() => selectOption(opt)}
                  style={[styles.dropdownItem, current === opt && { backgroundColor: colors.backgroundSelected }]}>
                  <Text style={{ color: opt.startsWith('➕') ? colors.primary : colors.text, fontWeight: current === opt || opt.startsWith('➕') ? '700' : '400' }}>
                    {opt}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}
            style={({ hovered }: any) => [
              styles.backBtn,
              { backgroundColor: colors.cardBg, borderColor: colors.border },
              hovered && { borderColor: colors.primary, transform: [{ scale: 1.05 }] },
            ]}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('profile.setupHeader')}</Text>
          <View style={{ width: 40 }} />
        </View>
        
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Profile Photo */}
          <View style={styles.photoContainer}>
            <Pressable onPress={pickImage} style={[styles.avatarFrame, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              {profilePhoto ? (
                <Image source={{ uri: profilePhoto }} style={styles.avatarImage} />
              ) : (
                <Ionicons name="camera-sharp" size={40} color={colors.textSecondary} />
              )}
            </Pressable>
            <Text style={[styles.photoLabel, { color: colors.primary }]} onPress={pickImage}>
              {t('profile.profilePhoto')}
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <InputField
              label={t('profile.fullName')}
              value={fullName}
              onChangeText={(t) => {
                setErrors({ ...errors, fullName: '' });
                setFullName(t);
              }}
              placeholder="e.g. Ramesh Kumar"
              error={errors.fullName}
            />

            <InputField
              label={t('profile.email')}
              value={email}
              onChangeText={setEmail}
              placeholder="ramesh@example.com"
              keyboardType="email-address"
            />

            <InputField
              label={t('profile.address')}
              value={addressLine}
              onChangeText={(t) => {
                setErrors({ ...errors, addressLine: '' });
                setAddressLine(t);
              }}
              placeholder="House No, Street name"
              error={errors.addressLine}
            />

            {/* Structured Selectors */}
            {renderDropdown('state', t('profile.state'), selectedState, dynamicStates)}
            {renderDropdown('district', t('profile.district'), selectedDistrict, dynamicDistricts.length > 0 ? dynamicDistricts : getDistrictsForState(selectedState))}
            
            <InputField
              label={t('profile.pincode')}
              value={pincode}
              onChangeText={(t) => {
                setErrors({ ...errors, pincode: '' });
                setPincode(t.replace(/\D/g, '').substring(0, 6));
              }}
              placeholder="522509"
              keyboardType="number-pad"
              error={errors.pincode}
            />

            {renderDropdown('village', t('profile.village'), selectedVillage, dynamicVillages.length > 0 ? dynamicVillages : ['Other / Enter Village Manually'])}

            <Pressable
              onPress={() => {
                setSelectedVillage('Other / Enter Village Manually');
              }}
              style={{ marginTop: -8, marginBottom: 12 }}
            >
              <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' }}>
                + Can't find your village? Click to type village name manually
              </Text>
            </Pressable>

            {(selectedVillage.includes('Other') || selectedVillage === 'Other / Enter Village Manually' || selectedVillage === 'Other / Add Custom Village' || !selectedVillage || dynamicVillages.length === 1) && (
              <InputField
                label="Custom Village / Ward Name *"
                value={customVillage}
                onChangeText={(text) => {
                  setErrors({ ...errors, customVillage: '' });
                  setCustomVillage(text);
                  if (!selectedVillage || !selectedVillage.includes('Other')) {
                    setSelectedVillage('Other / Enter Village Manually');
                  }
                }}
                placeholder="Type your village or ward name"
                error={errors.customVillage}
              />
            )}


            {renderDropdown('mandal', t('profile.mandal'), selectedMandal, dynamicMandals.length > 0 ? dynamicMandals : getMandalsForDistrict(selectedDistrict))}


            {/* Language Preference */}
            <View style={styles.dropdownContainer}>
              <Text style={[styles.dropdownLabel, { color: colors.textSecondary }]}>{t('profile.language')}</Text>
              <View style={styles.langRow}>
                {['en', 'te', 'hi', 'ta'].map((langCode) => (
                  <Pressable
                    key={langCode}
                    onPress={() => setPreferredLanguage(langCode)}
                    style={[
                      styles.langChip,
                      { backgroundColor: colors.cardBg, borderColor: colors.border },
                      preferredLanguage === langCode && { backgroundColor: colors.primary, borderColor: colors.primary }
                    ]}>
                    <Text
                      style={{
                        fontWeight: '700',
                        color: preferredLanguage === langCode ? colors.white : colors.textSecondary,
                        fontSize: 14,
                      }}>
                      {langCode === 'te' ? 'తెలుగు' : langCode === 'hi' ? 'हिन्दी' : langCode === 'ta' ? 'தமிழ்' : 'English'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Permanent Warning */}
            <View style={[styles.warningBadge, { backgroundColor: colors.accent + '10', borderColor: colors.accent + '25' }]}>
              <Ionicons name="information-circle" size={20} color={colors.accent} />
              <Text style={[styles.warningText, { color: colors.text }]}>
                {t('profile.selectVillageWarning')}
              </Text>
            </View>

            <Button
              title={t('profile.saveProfile')}
              onPress={handleSaveProfile}
              loading={loading}
              size="large"
              style={{ marginTop: Spacing.four, marginBottom: Spacing.six, backgroundColor: colors.primary }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  photoContainer: {
    alignItems: 'center',
    marginVertical: Spacing.three,
  },
  avatarFrame: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  photoLabel: {
    marginTop: Spacing.two,
    fontWeight: '700',
    fontSize: 15,
  },
  form: {
    marginTop: Spacing.two,
  },
  dropdownContainer: {
    marginBottom: Spacing.three,
  },
  dropdownLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: Spacing.one,
  },
  dropdownTrigger: {
    height: 48,
    borderWidth: 1,
    borderRadius: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.two,
  },
  dropdownList: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    marginTop: 4,
    maxHeight: 180,
    overflow: 'scroll',
    zIndex: 100,
  },
  dropdownItem: {
    padding: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  langRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
    marginTop: Spacing.one,
  },
  langChip: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  warningBadge: {
    flexDirection: 'row',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    marginTop: Spacing.two,
    gap: Spacing.two,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
