// Name pools for made-up players. A player's name is a first name and a surname from the same region,
// picked with a seeded random generator, so every squad is the same on every visit. None are real cricketers.
export const POOLS = {
  southAsia: {
    m: ['Aarav', 'Kabir', 'Ishaan', 'Reyansh', 'Vihaan', 'Arnav', 'Dhruv', 'Kian', 'Tanmay', 'Yuvan', 'Advik', 'Pranav', 'Saahil', 'Neel', 'Ritvik', 'Ojas', 'Hriday', 'Atharv', 'Daksh', 'Lakshit', 'Nirav', 'Parth', 'Mihir', 'Siddhant', 'Veer', 'Ekansh', 'Raghav', 'Jivin'],
    f: ['Aanya', 'Myra', 'Kiara', 'Saanvi', 'Ira', 'Navya', 'Anvi', 'Tara', 'Riya', 'Mehr', 'Prisha', 'Ishita', 'Diya', 'Avni', 'Kavya', 'Nitara', 'Siya', 'Trisha', 'Zoya', 'Pihu'],
    s: ['Bhardwaj', 'Kulkarni', 'Raghunath', 'Deshpande', 'Iyengar', 'Chawla', 'Thakkar', 'Mahajan', 'Venkatesh', 'Saxena', 'Bhatnagar', 'Joshi', 'Malhotra', 'Rathore', 'Nambiar', 'Bajwa', 'Kapadia', 'Sethi', 'Ahluwalia', 'Pillai', 'Shetty', 'Dhillon', 'Kashyap', 'Varma', 'Gokhale', 'Mehta', 'Talwar', 'Rawal'],
  },
  pak: {
    m: ['Zayan', 'Rayyan', 'Hamza', 'Danish', 'Faraz', 'Junaid', 'Taimur', 'Zubair', 'Saad', 'Usman', 'Moiz', 'Arsalan', 'Kashan', 'Nabeel', 'Sarim', 'Waleed', 'Ahsan', 'Haris'],
    f: ['Hira', 'Mahnoor', 'Areeba', 'Zainab', 'Iqra', 'Sana', 'Laiba', 'Anaya'],
    s: ['Qureshi', 'Siddiqui', 'Chaudhry', 'Durrani', 'Malik', 'Rana', 'Butt', 'Mirza', 'Shah', 'Abbasi', 'Niazi', 'Sheikh', 'Gondal', 'Warraich', 'Lodhi', 'Paracha'],
  },
  lanka: {
    m: ['Kasun', 'Dilan', 'Nuwan', 'Sahan', 'Lahiru', 'Chamod', 'Isuru', 'Ravindu', 'Pasindu', 'Tharindu', 'Sandun', 'Kavindu', 'Yasiru', 'Hasitha'],
    f: ['Nethmi', 'Sachini', 'Hansika'],
    s: ['Wijeratne', 'Gunasekara', 'Dissanayake', 'Ranatunge', 'Karunaratne', 'Senanayake', 'Abeysekera', 'Herath', 'Pathirana', 'Wickramasinghe', 'Jayakody', 'Liyanage', 'Rajapaksha', 'Amarasinghe'],
  },
  bangla: {
    m: ['Tanvir', 'Rakibul', 'Shoriful', 'Ashik', 'Nayeem', 'Rishad', 'Afif', 'Mahfuz', 'Jakir', 'Sabbir', 'Imon', 'Tawhid', 'Nahid', 'Rony'],
    f: ['Nusrat', 'Farzana'],
    s: ['Hossain', 'Chowdhury', 'Talukder', 'Mridha', 'Sarkar', 'Bhuiyan', 'Khandaker', 'Molla', 'Patwary', 'Sikder', 'Majumder', 'Howlader'],
  },
  afghan: {
    m: ['Zamir', 'Karim', 'Noor', 'Sediq', 'Waheed', 'Farid', 'Hashmat', 'Ijaz', 'Qais', 'Shafiq', 'Bilal', 'Asif', 'Sharif', 'Yama'],
    f: ['Mariam'],
    s: ['Sangarzai', 'Zarifi', 'Safi', 'Ahmadzai', 'Kakar', 'Mangal', 'Shinwari', 'Taniwal', 'Wardak', 'Noorzai', 'Jabarkhil', 'Sultani'],
  },
  nepal: {
    m: ['Aashish', 'Bibek', 'Dipendra', 'Kushal', 'Pratik', 'Sompal', 'Gulshan', 'Arjun', 'Bhim', 'Lalit', 'Sagar', 'Rupesh', 'Anil', 'Kamal'],
    f: ['Rubina'],
    s: ['Bhandari', 'Gurung', 'Thapa', 'Shrestha', 'Magar', 'Rai', 'Karki', 'Adhikari', 'Basnet', 'Tamang', 'Khadka', 'Pokharel'],
  },
  gulf: {
    m: ['Aryan', 'Basil', 'Junaid', 'Rohan', 'Zahoor', 'Alishan', 'Vriitya', 'Hamdan', 'Fahad', 'Karthik', 'Ayaan', 'Sufyan', 'Jatinder', 'Kaleem', 'Shoaib', 'Naseem'],
    f: ['Esha'],
    s: ['Lakhani', 'Hameed', 'Farooq', 'Sharaf', 'Prakash', 'Khanzada', 'Aravind', 'Javed', 'Nadeem', 'Maqsood', 'Mustafa', 'Ilyas', 'Rafiq', 'Ghouse'],
  },
  anglo: {
    m: ['Oliver', 'Harvey', 'Theo', 'Archie', 'Finley', 'Callum', 'Rory', 'Hamish', 'Felix', 'Toby', 'Lachlan', 'Angus', 'Declan', 'Ewan', 'Barnaby', 'Rhys', 'Ollie', 'Kieran', 'Jasper', 'Nate', 'Tristan', 'Quinn', 'Fraser', 'Hugo', 'Elliot', 'Benedict', 'Lewis', 'Corey'],
    f: ['Isla', 'Poppy', 'Matilda', 'Freya', 'Harriet', 'Imogen', 'Georgie', 'Elsie', 'Maisie', 'Ruby', 'Phoebe', 'Tilly', 'Hattie', 'Darcy', 'Willow', 'Lottie', 'Esme', 'Clover', 'Bridie', 'Sienna'],
    s: ['Ashcroft', 'Pemberton', 'Hollins', 'Whitlock', 'Farrow', 'Kingsley', 'Thornbury', 'Mallory', 'Ellwood', 'Cartwright', 'Rowntree', 'Hargreaves', 'Blackwood', 'Fairbairn', 'Lockhart', 'Calloway', 'Westbrook', 'Penrose', 'Ridley', 'Stanhope', 'Burrell', 'Harlow', 'Winslow', 'Aldridge', 'Langford', 'Coburn', 'Merriman', 'Sutcliffe'],
  },
  kiwi: {
    m: ['Kauri', 'Nikau', 'Manaia', 'Tama', 'Wiremu', 'Hemi', 'Ari', 'Rawiri', 'Blair', 'Logan', 'Corban', 'Tane'],
    f: ['Aroha', 'Kaia', 'Mere', 'Ngaio', 'Anahera', 'Hana', 'Talia', 'Piper'],
    s: ['Tamihana', 'Ngata', 'Ruatapu', 'Paewai', 'Horomona', 'McAllister', 'Fenwick', 'Galbraith', 'Whitcombe', 'Duncliffe', 'Mairs', 'Kerrigan'],
  },
  africa: {
    m: ['Thabo', 'Sipho', 'Lungile', 'Kagiso', 'Neo', 'Bongani', 'Tendai', 'Tinashe', 'Kudzai', 'Tafadzwa', 'Ruan', 'Pieter', 'Jaco', 'Wian', 'Dewald', 'Liyema', 'Junior', 'Zane', 'Lethabo', 'Mpho'],
    f: ['Lerato', 'Ayanda', 'Zinhle'],
    s: ['Mokoena', 'Ndlovu', 'Dlamini', 'Venter', 'Botha', 'Pretorius', 'Mavuso', 'Chikowore', 'Mutasa', 'Nyathi', 'Fourie', 'Visagie', 'Kotze', 'Shikongo', 'Nghipandulwa', 'Mahlangu', 'Van Wyk', 'Hlongwane'],
  },
  caribbean: {
    m: ['Jaden', 'Kemar', 'Dorian', 'Romario', 'Tariq', 'Akeem', 'Jermaine', 'Kavem', 'Tevin', 'Odean', 'Rashawn', 'Damion', 'Kirstan', 'Nkrumah'],
    f: ['Shanice'],
    s: ['Gittens', 'Holloway', 'Charlesworth', 'Baptiste', 'Alleyne', 'Mayers', 'Seales', 'Phillip', 'Sinclair', 'Bascombe', 'Forde', 'Drakes'],
  },
  dutch: {
    m: ['Bas', 'Daan', 'Teun', 'Joris', 'Sem', 'Wout', 'Floris', 'Max', 'Stijn', 'Niels', 'Ruben', 'Thijs'],
    f: ['Femke'],
    s: ['de Groot', 'van Dijk', 'Visser', 'Bakker', 'Hendriks', 'van Beek', 'Mulder', 'Vos', 'Klaassen', 'Brouwer', 'Dekker', 'Jansen'],
  },
  scots: {
    m: ['Hamish', 'Callum', 'Murray', 'Euan', 'Struan', 'Ruaridh', 'Alasdair', 'Gregor', 'Finlay', 'Brodie', 'Craig', 'Innes'],
    f: ['Kirsty'],
    s: ['MacLeod', 'Buchanan', 'Drummond', 'Strachan', 'Munro', 'Galloway', 'Kinnear', 'Rennie', 'Lennox', 'Ferguson', 'Dalgleish', 'Urquhart'],
  },
  americas: {
    m: ['Saurabh', 'Aaron', 'Monank', 'Nitish', 'Dilpreet', 'Harmeet', 'Kaleb', 'Jordan', 'Pargat', 'Ravinderpal', 'Nikhil', 'Shreyas', 'Corey', 'Dillon', 'Ansh', 'Kevin'],
    f: ['Sindhu'],
    s: ['Varadan', 'Gajanand', 'Hillier', 'Kumaran', 'Soberano', 'Thompson', 'Hartwell', 'Mallik', 'Sandhu', 'Pathak', 'Kirby', 'Brar', 'Manning', 'Gordon'],
  },
};
