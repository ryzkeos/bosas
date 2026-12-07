export interface SpeciesSeed {
  scientific_name: string;
  habitat: string;
  diet: string;
  lifespan: string;
  size: string;
  conservation_status: string;
  fun_fact: string;
}

export interface AnimalSeed {
  name: string;
  description: string;
  icon?: string;
  children?: AnimalSeed[];
  species?: SpeciesSeed;
}

export const root_seed = {
  name: "Animals",
  description: "Kingdom Animalia. Living things made of many cells that eat other living things for energy, and that can usually move on their own.",
};

const node = (name: string, description: string, ...children: AnimalSeed[]): AnimalSeed => ({ name, description, children });

const species = (name: string, description: string, scientific_name: string, habitat: string, diet: string, lifespan: string, size: string, conservation_status: string, fun_fact: string): AnimalSeed => ({
  name,
  description,
  species: { scientific_name, habitat, diet, lifespan, size, conservation_status, fun_fact },
});

export const animals: AnimalSeed[] = [
  {
    ...node(
      "Vertebrates",
      "Animals with a backbone. An inner skeleton supports the body and protects the spinal cord.",
      node(
        "Mammals",
        "Class Mammalia. Warm-blooded animals with hair or fur that feed their young with milk.",
        node(
          "Carnivora",
          "An order of mammals with teeth built for cutting meat, although some members also eat plants.",
          node(
            "Canidae",
            "The dog family: wolves, foxes and dogs. They have long snouts and a strong sense of smell.",
            node(
              "Canis",
              "A genus of dog-like animals that includes wolves, coyotes and domestic dogs.",
              species("Dog", "A domestic animal descended from wolves and kept as a companion and working partner.", "Canis lupus familiaris", "Homes, farms and communities worldwide", "Omnivore", "10 to 13 years", "15 to 110 cm tall, by breed", "Domesticated", "A dog's sense of smell is far stronger than a human's."),
            ),
          ),
          node(
            "Felidae",
            "The cat family. Agile hunters with sharp claws and good night vision.",
            node(
              "Felis",
              "A genus of small wild and domestic cats.",
              species("Cat", "A small domestic hunter kept as a pet around the world.", "Felis catus", "Homes and towns worldwide", "Carnivore", "12 to 18 years", "About 46 cm long, without the tail", "Domesticated", "Cats can turn their ears toward a sound without moving their head."),
            ),
          ),
        ),
        node(
          "Artiodactyla",
          "An order that holds even-toed hoofed mammals and also whales, which share the same ancestors.",
          node(
            "Balaenopteridae",
            "The rorqual family: large whales with pleated throats that open wide to feed.",
            node(
              "Balaenoptera",
              "A genus of rorquals that includes the blue whale and the fin whale.",
              species("Whale", "The blue whale, a sea mammal that breathes air through a blowhole.", "Balaenoptera musculus", "Open oceans", "Carnivore, mostly krill", "70 to 90 years", "Up to about 30 m long", "Endangered", "The blue whale is the largest animal known to have lived."),
            ),
          ),
        ),
      ),
      node(
        "Birds",
        "Class Aves. Warm-blooded animals with feathers, beaks and hard-shelled eggs.",
        node(
          "Accipitriformes",
          "An order of daytime birds of prey with hooked beaks and strong talons.",
          node(
            "Accipitridae",
            "The family of hawks, kites and eagles.",
            node(
              "Haliaeetus",
              "A genus of sea eagles that hunt near water.",
              species("Eagle", "The bald eagle, a large bird of prey with a white head.", "Haliaeetus leucocephalus", "Coasts, lakes and rivers of North America", "Carnivore, mostly fish", "20 to 30 years", "Wingspan of about 1.8 to 2.3 m", "Least Concern", "Bald eagles reuse and enlarge the same nest for years."),
            ),
          ),
        ),
      ),
      node(
        "Reptiles",
        "Class Reptilia. Animals with dry scaly skin that rely mostly on outside heat to stay warm.",
        node(
          "Squamata",
          "The order of lizards and snakes. They shed their skin as they grow.",
          node(
            "Elapidae",
            "A family of venomous snakes with fixed front fangs.",
            node(
              "Ophiophagus",
              "A genus of large snake-eating cobras.",
              species("Snake", "The king cobra, a long venomous snake of Asian forests.", "Ophiophagus hannah", "Forests of South and Southeast Asia", "Carnivore, mostly other snakes", "About 20 years", "3 to 5.5 m long", "Vulnerable", "The female king cobra builds a nest for her eggs."),
            ),
          ),
        ),
      ),
      node(
        "Amphibians",
        "Class Amphibia. Animals with moist skin that usually start life in water and later live on land.",
        node(
          "Anura",
          "The order of frogs and toads. Adults have no tail and have strong hind legs.",
          node(
            "Ranidae",
            "The family of true frogs, with smooth skin and webbed hind feet.",
            node(
              "Lithobates",
              "A genus of true frogs from the Americas.",
              species("Frog", "The American bullfrog, a large frog with a deep call.", "Lithobates catesbeianus", "Ponds, lakes and slow rivers", "Carnivore", "7 to 9 years", "9 to 15 cm long", "Least Concern", "A bullfrog can stay a tadpole for more than a year."),
            ),
          ),
        ),
      ),
      node(
        "Fish",
        "Ray-finned fishes (class Actinopterygii). They live in water, breathe with gills and move with fins.",
        node(
          "Scombriformes",
          "An order of mostly fast swimming sea fish such as mackerels and tunas.",
          node(
            "Scombridae",
            "The family of mackerels, bonitos and tunas.",
            node(
              "Thunnus",
              "The genus of true tunas, built for long and fast swimming.",
              species("Tuna", "The yellowfin tuna, a fast fish of warm oceans.", "Thunnus albacares", "Tropical and subtropical oceans", "Carnivore", "About 7 years", "Up to about 2 m long", "Least Concern", "Tunas can keep parts of their body warmer than the water around them."),
            ),
          ),
        ),
      ),
    ),
    icon: "tree",
  },
  {
    ...node(
      "Invertebrates",
      "Animals without a backbone. Most animal species belong to this group.",
      node(
        "Insects",
        "Class Insecta. Six legs, three body parts and usually wings.",
        node(
          "Lepidoptera",
          "The order of butterflies and moths, with wings covered in tiny scales.",
          node(
            "Nymphalidae",
            "The family of brush-footed butterflies, whose front legs are very small.",
            node(
              "Danaus",
              "A genus of milkweed butterflies.",
              species("Butterfly", "The monarch butterfly, known for its orange and black wings.", "Danaus plexippus", "Meadows and fields with milkweed", "Herbivore, leaves and nectar", "2 to 6 weeks, longer for migrants", "Wingspan of about 9 to 10 cm", "Not globally threatened", "Some monarchs migrate thousands of kilometres."),
            ),
          ),
        ),
      ),
      node(
        "Arachnids",
        "Class Arachnida. Eight legs and two main body parts, with no wings or antennae.",
        node(
          "Araneae",
          "The order of spiders. Most make silk and have venomous fangs.",
          node(
            "Theraphosidae",
            "The tarantula family: large hairy spiders.",
            node(
              "Brachypelma",
              "A genus of colourful tarantulas from Mexico.",
              species("Spider", "The Mexican redknee tarantula, with orange-red leg joints.", "Brachypelma hamorii", "Dry forests and scrub of western Mexico", "Carnivore, mostly insects", "Females 20 years or more", "Leg span of about 15 cm", "Vulnerable", "It can flick irritating hairs from its body to defend itself."),
            ),
          ),
        ),
      ),
      node(
        "Mollusks",
        "Phylum Mollusca, shown here through class Cephalopoda. Soft-bodied animals, some with shells.",
        node(
          "Octopoda",
          "The order of octopuses, with eight arms and no outer shell.",
          node(
            "Octopodidae",
            "The largest family of octopuses, mostly living on the sea floor.",
            node(
              "Octopus",
              "A genus of intelligent octopuses that can change colour.",
              species("Octopus", "The common octopus, a clever sea animal with eight arms.", "Octopus vulgaris", "Coastal seas and reefs", "Carnivore, crabs and shellfish", "1 to 2 years", "Up to about 1 m including arms", "Least Concern", "An octopus has three hearts and blue blood."),
            ),
          ),
        ),
      ),
    ),
    icon: "leaf",
  },
];
