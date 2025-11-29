export const getJudgeParadigm = {

    GET: async (req, res) => {

        const db = req.db;

        let judgeId = null;

        if (req.params.judgeId !== undefined) {
            judgeId = parseInt(req.params.judgeId);
        } else {
            const first = req.params.first;
            const last = req.params.last;

            const judges = await db.sequelize.query(`
                select
					person.id, person.first, person.last,
					GROUP_CONCAT(chapter.name SEPARATOR ', '),
					paradigm.timestamp timestamp
				from (person, person_setting paradigm)

					left join chapter_judge
						on chapter_judge.person = person.id

					left join chapter
						on chapter.id = chapter_judge.chapter

				where person.id > 0
					$limit
					and paradigm.person = person.id
					and paradigm.tag = 'paradigm'

					and not exists (
						select banned.id
						from person_setting banned
						where banned.person = person.id
						and banned.tag = 'banned'
					)

					and not exists (
						select email_unconfirmed.id
							from person_setting email_unconfirmed
						where email_unconfirmed.person = person.id
							and email_unconfirmed.tag = 'email_unconfirmed'
							and email_unconfirmed.value = 1
					)

				$review_limit

				group by person.id
				limit 75
			`)
        }



		const sectionId = parseInt(req.params.sectionId);

		const ballots = await db.sequelize.query(`
			select
				ballot.id, ballot.entry, ballot.side
			from ballot
			where ballot.judge = :judgeId
				and ballot.panel = :sectionId
		`, {
			replacements: {
				sectionId,
				judgeId,
			},
			type : db.Sequelize.QueryTypes.SELECT,
		});

		const ballotData = {
			affBallot: 0,
			negBallot: 0,
		};

		for (const ballot of ballots) {
			if (ballot.side === 1) {
				ballotData.affBallot = ballot.id;
			}

			if (ballot.side === 2) {
				ballotData.negBallot = ballot.id;
			}
		}

		return res.status(200).json(ballotData);
	},
};
